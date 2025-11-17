'use client'

import { useState } from 'react'

interface Post {
  id: string
  platform: string
  content: string
  imageUrl?: string
  status: 'creating' | 'posting' | 'posted' | 'failed'
  timestamp: string
  error?: string
}

export default function Home() {
  const [posts, setPosts] = useState<Post[]>([])
  const [topic, setTopic] = useState('')
  const [platforms, setPlatforms] = useState<string[]>(['instagram'])
  const [isProcessing, setIsProcessing] = useState(false)
  const [fbToken, setFbToken] = useState('')
  const [igToken, setIgToken] = useState('')
  const [fbPageId, setFbPageId] = useState('')
  const [igAccountId, setIgAccountId] = useState('')

  const togglePlatform = (platform: string) => {
    setPlatforms(prev =>
      prev.includes(platform)
        ? prev.filter(p => p !== platform)
        : [...prev, platform]
    )
  }

  const createAndPost = async () => {
    if (!topic.trim()) {
      alert('Please enter a topic')
      return
    }

    if (platforms.length === 0) {
      alert('Please select at least one platform')
      return
    }

    setIsProcessing(true)

    try {
      const response = await fetch('/api/create-post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          platforms,
          fbToken,
          igToken,
          fbPageId,
          igAccountId,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create posts')
      }

      setPosts(prev => [...result.posts, ...prev])
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-2xl shadow-2xl p-8 mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            🤖 Social Media AI Agent
          </h1>
          <p className="text-gray-600 mb-8">
            Autonomous post creation and publishing for Instagram and Facebook
          </p>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                What should we post about?
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., sustainable fashion tips, productivity hacks, healthy recipes..."
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-purple-500 focus:outline-none text-gray-800"
                disabled={isProcessing}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Select Platforms
              </label>
              <div className="flex gap-4">
                <button
                  onClick={() => togglePlatform('instagram')}
                  className={`flex-1 py-3 px-6 rounded-lg font-semibold transition-all ${
                    platforms.includes('instagram')
                      ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
                      : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                  }`}
                  disabled={isProcessing}
                >
                  📷 Instagram
                </button>
                <button
                  onClick={() => togglePlatform('facebook')}
                  className={`flex-1 py-3 px-6 rounded-lg font-semibold transition-all ${
                    platforms.includes('facebook')
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                  }`}
                  disabled={isProcessing}
                >
                  📘 Facebook
                </button>
              </div>
            </div>

            <div className="border-t pt-6">
              <details className="cursor-pointer">
                <summary className="text-sm font-semibold text-gray-700 mb-4">
                  🔑 API Credentials (Optional - for real posting)
                </summary>
                <div className="space-y-3 mt-4 bg-gray-50 p-4 rounded-lg">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Facebook Access Token</label>
                    <input
                      type="password"
                      value={fbToken}
                      onChange={(e) => setFbToken(e.target.value)}
                      placeholder="Enter Facebook access token"
                      className="w-full px-3 py-2 border border-gray-300 rounded text-sm text-gray-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Facebook Page ID</label>
                    <input
                      type="text"
                      value={fbPageId}
                      onChange={(e) => setFbPageId(e.target.value)}
                      placeholder="Enter Facebook page ID"
                      className="w-full px-3 py-2 border border-gray-300 rounded text-sm text-gray-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Instagram Access Token</label>
                    <input
                      type="password"
                      value={igToken}
                      onChange={(e) => setIgToken(e.target.value)}
                      placeholder="Enter Instagram access token"
                      className="w-full px-3 py-2 border border-gray-300 rounded text-sm text-gray-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Instagram Business Account ID</label>
                    <input
                      type="text"
                      value={igAccountId}
                      onChange={(e) => setIgAccountId(e.target.value)}
                      placeholder="Enter Instagram account ID"
                      className="w-full px-3 py-2 border border-gray-300 rounded text-sm text-gray-800"
                    />
                  </div>
                  <p className="text-xs text-gray-500 italic">
                    Note: Without credentials, the agent will create posts but simulate posting (demo mode)
                  </p>
                </div>
              </details>
            </div>

            <button
              onClick={createAndPost}
              disabled={isProcessing}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-4 px-6 rounded-lg font-bold text-lg hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg"
            >
              {isProcessing ? '🤖 Agent Working...' : '🚀 Create & Post Automatically'}
            </button>
          </div>
        </div>

        {posts.length > 0 && (
          <div className="bg-white rounded-2xl shadow-2xl p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">📊 Post History</h2>
            <div className="space-y-4">
              {posts.map((post) => (
                <div
                  key={post.id}
                  className="border-2 border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-3">
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                        post.platform === 'instagram'
                          ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
                          : 'bg-blue-600 text-white'
                      }`}>
                        {post.platform === 'instagram' ? '📷 Instagram' : '📘 Facebook'}
                      </span>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        post.status === 'posted'
                          ? 'bg-green-100 text-green-700'
                          : post.status === 'failed'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {post.status === 'posted' ? '✅ Posted' :
                         post.status === 'failed' ? '❌ Failed' :
                         post.status === 'posting' ? '⏳ Posting' : '🔄 Creating'}
                      </span>
                    </div>
                    <span className="text-xs text-gray-500">{post.timestamp}</span>
                  </div>

                  {post.imageUrl && (
                    <img
                      src={post.imageUrl}
                      alt="Post"
                      className="w-full h-64 object-cover rounded-lg mb-4"
                    />
                  )}

                  <p className="text-gray-700 whitespace-pre-wrap">{post.content}</p>

                  {post.error && (
                    <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">
                      {post.error}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
