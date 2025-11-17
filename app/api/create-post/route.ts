import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || 'dummy-key',
})

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'dummy-key',
})

interface PostRequest {
  topic: string
  platforms: string[]
  fbToken?: string
  igToken?: string
  fbPageId?: string
  igAccountId?: string
}

async function generatePostContent(topic: string, platform: string): Promise<string> {
  const message = await anthropic.messages.create({
    model: 'claude-3-5-sonnet-20241022',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: `Create an engaging ${platform} post about: ${topic}

Requirements:
- Write in a conversational, authentic tone
- Include relevant hashtags (3-5 for Instagram, 2-3 for Facebook)
- Keep it concise but impactful
- Add emoji where appropriate
- Make it shareable and engaging
- No need for image description, just the post text

Return ONLY the post text, nothing else.`,
      },
    ],
  })

  const content = message.content[0]
  return content.type === 'text' ? content.text : ''
}

async function generateImage(topic: string): Promise<string> {
  try {
    const response = await openai.images.generate({
      model: 'dall-e-3',
      prompt: `Create a vibrant, eye-catching social media post image about: ${topic}. Modern, professional design with bold colors. No text overlay.`,
      n: 1,
      size: '1024x1024',
      quality: 'standard',
    })

    return response.data?.[0]?.url || ''
  } catch (error) {
    console.error('Image generation failed:', error)
    return ''
  }
}

async function postToFacebook(
  content: string,
  imageUrl: string,
  token: string,
  pageId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const formData = new URLSearchParams()
    formData.append('message', content)
    if (imageUrl) {
      formData.append('url', imageUrl)
    }
    formData.append('access_token', token)

    const endpoint = imageUrl
      ? `https://graph.facebook.com/v18.0/${pageId}/photos`
      : `https://graph.facebook.com/v18.0/${pageId}/feed`

    const response = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error?.message || 'Facebook API error')
    }

    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

async function postToInstagram(
  content: string,
  imageUrl: string,
  token: string,
  accountId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!imageUrl) {
      return { success: false, error: 'Instagram requires an image' }
    }

    // Step 1: Create media container
    const containerResponse = await fetch(
      `https://graph.facebook.com/v18.0/${accountId}/media`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image_url: imageUrl,
          caption: content,
          access_token: token,
        }),
      }
    )

    const containerData = await containerResponse.json()

    if (!containerResponse.ok) {
      throw new Error(containerData.error?.message || 'Failed to create media container')
    }

    const creationId = containerData.id

    // Step 2: Publish the container
    await new Promise(resolve => setTimeout(resolve, 2000))

    const publishResponse = await fetch(
      `https://graph.facebook.com/v18.0/${accountId}/media_publish`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          creation_id: creationId,
          access_token: token,
        }),
      }
    )

    const publishData = await publishResponse.json()

    if (!publishResponse.ok) {
      throw new Error(publishData.error?.message || 'Failed to publish media')
    }

    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: PostRequest = await request.json()
    const { topic, platforms, fbToken, igToken, fbPageId, igAccountId } = body

    if (!topic || !platforms || platforms.length === 0) {
      return NextResponse.json(
        { error: 'Topic and platforms are required' },
        { status: 400 }
      )
    }

    const posts = []

    for (const platform of platforms) {
      const postId = `${platform}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

      // Generate content
      const content = await generatePostContent(topic, platform)

      // Generate image
      const imageUrl = await generateImage(topic)

      const post: any = {
        id: postId,
        platform,
        content,
        imageUrl,
        status: 'posting',
        timestamp: new Date().toLocaleString(),
      }

      // Attempt to post
      if (platform === 'facebook' && fbToken && fbPageId) {
        const result = await postToFacebook(content, imageUrl, fbToken, fbPageId)
        post.status = result.success ? 'posted' : 'failed'
        if (!result.success) {
          post.error = result.error
        }
      } else if (platform === 'instagram' && igToken && igAccountId) {
        const result = await postToInstagram(content, imageUrl, igToken, igAccountId)
        post.status = result.success ? 'posted' : 'failed'
        if (!result.success) {
          post.error = result.error
        }
      } else {
        // Demo mode - simulate successful posting
        await new Promise(resolve => setTimeout(resolve, 1000))
        post.status = 'posted'
        post.error = 'Demo mode - post created but not published (no credentials provided)'
      }

      posts.push(post)
    }

    return NextResponse.json({ posts })
  } catch (error: any) {
    console.error('Error creating posts:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create posts' },
      { status: 500 }
    )
  }
}
