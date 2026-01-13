import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'
import {
  MessageCircle,
  X,
  Send,
  ThumbsUp,
  ThumbsDown,
  Minus,
  User,
  Bot,
  AlertCircle
} from 'lucide-react'

// Agent ID from workflow.json
const AGENT_ID = "6966a9501f8ceefab63133d1"

// TypeScript interfaces based on actual_test_response from schema
interface SupportAgentResult {
  answer: string
  confidence: string
  sources: any[]
  suggested_actions: string[]
  escalation_needed: boolean
  disclaimer: string
}

interface Message {
  id: string
  role: 'user' | 'agent'
  content: string
  timestamp: Date
  confidence?: string
  suggested_actions?: string[]
  escalation_needed?: boolean
  disclaimer?: string
  feedbackGiven?: boolean
}

// Chat bubble component
function ChatBubble({ message, onFeedback }: { message: Message; onFeedback?: (messageId: string, positive: boolean) => void }) {
  const isUser = message.role === 'user'

  return (
    <div className={cn(
      "flex gap-3 mb-4",
      isUser ? "flex-row-reverse" : "flex-row"
    )}>
      {/* Avatar */}
      <div className={cn(
        "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center",
        isUser ? "bg-blue-600" : "bg-gray-200"
      )}>
        {isUser ? (
          <User className="w-5 h-5 text-white" />
        ) : (
          <Bot className="w-5 h-5 text-gray-700" />
        )}
      </div>

      {/* Message content */}
      <div className={cn(
        "flex-1 max-w-[75%]",
        isUser ? "items-end" : "items-start"
      )}>
        {/* Bubble */}
        <div className={cn(
          "rounded-2xl px-4 py-2.5 break-words",
          isUser
            ? "bg-blue-600 text-white rounded-br-sm"
            : "bg-gray-100 text-gray-900 rounded-bl-sm"
        )}>
          {/* Agent response with formatting */}
          {!isUser && message.content.includes('\n') ? (
            <div className="space-y-2">
              {message.content.split('\n').map((line, i) => (
                line.trim() ? <p key={i} className="text-sm leading-relaxed">{line}</p> : <br key={i} />
              ))}
            </div>
          ) : (
            <p className="text-sm leading-relaxed">{message.content}</p>
          )}
        </div>

        {/* Metadata row */}
        <div className={cn(
          "flex items-center gap-2 mt-1 px-1",
          isUser ? "flex-row-reverse" : "flex-row"
        )}>
          {/* Timestamp */}
          <span className="text-xs text-gray-500">
            {message.timestamp.toLocaleTimeString('en-US', {
              hour: 'numeric',
              minute: '2-digit'
            })}
          </span>

          {/* Confidence badge for agent messages */}
          {!isUser && message.confidence && (
            <Badge
              variant={message.confidence === 'high' ? 'default' : 'secondary'}
              className={cn(
                "text-xs h-5",
                message.confidence === 'high'
                  ? "bg-green-100 text-green-800 hover:bg-green-100"
                  : "bg-yellow-100 text-yellow-800 hover:bg-yellow-100"
              )}
            >
              {message.confidence === 'high' ? 'High confidence' : 'Uncertain'}
            </Badge>
          )}
        </div>

        {/* Disclaimer banner */}
        {!isUser && message.disclaimer && (
          <div className="mt-2 flex items-start gap-2 bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-2">
            <AlertCircle className="w-4 h-4 text-yellow-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-yellow-800">{message.disclaimer}</p>
          </div>
        )}

        {/* Suggested actions as quick reply chips */}
        {!isUser && message.suggested_actions && message.suggested_actions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {message.suggested_actions.slice(0, 3).map((action, idx) => (
              <Button
                key={idx}
                variant="outline"
                size="sm"
                className="h-7 text-xs bg-white hover:bg-gray-50 text-gray-700 border-gray-300"
              >
                {action}
              </Button>
            ))}
          </div>
        )}

        {/* Feedback buttons */}
        {!isUser && onFeedback && !message.feedbackGiven && (
          <div className="mt-2 flex items-center gap-2">
            <span className="text-xs text-gray-500">Was this helpful?</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 hover:bg-green-50"
              onClick={() => onFeedback(message.id, true)}
            >
              <ThumbsUp className="w-3.5 h-3.5 text-gray-500 hover:text-green-600" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 hover:bg-red-50"
              onClick={() => onFeedback(message.id, false)}
            >
              <ThumbsDown className="w-3.5 h-3.5 text-gray-500 hover:text-red-600" />
            </Button>
          </div>
        )}

        {message.feedbackGiven && (
          <p className="mt-1 text-xs text-gray-500 italic">Thank you for your feedback!</p>
        )}
      </div>
    </div>
  )
}

// Typing indicator component
function TypingIndicator() {
  return (
    <div className="flex gap-3 mb-4">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
        <Bot className="w-5 h-5 text-gray-700" />
      </div>
      <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1">
        <div className="flex gap-1">
          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  )
}

// Main Home component with chat widget
export default function Home() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]')
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
      }
    }
  }, [messages, loading])

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen])

  // Initialize with sample conversation on first open
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const sampleMessages: Message[] = [
        {
          id: '1',
          role: 'agent',
          content: 'Hello! Welcome to our support chat. How can I help you today?',
          timestamp: new Date(Date.now() - 300000),
          confidence: 'high',
          suggested_actions: ['Ask about products', 'Technical support', 'Account help']
        }
      ]
      setMessages(sampleMessages)
    }
  }, [isOpen, messages.length])

  const handleSend = async () => {
    if (!input.trim() || loading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const result = await callAIAgent(input.trim(), AGENT_ID)

      if (result.success && result.response.status === 'success') {
        const agentData = result.response.result as SupportAgentResult

        const agentMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'agent',
          content: agentData.answer || 'I apologize, but I was unable to generate a response. Please try again.',
          timestamp: new Date(),
          confidence: agentData.confidence || 'medium',
          suggested_actions: agentData.suggested_actions || [],
          escalation_needed: agentData.escalation_needed || false,
          disclaimer: agentData.disclaimer || '',
          feedbackGiven: false
        }

        setMessages(prev => [...prev, agentMessage])
      } else {
        // Error handling
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'agent',
          content: 'I apologize, but I encountered an error processing your request. Please try again.',
          timestamp: new Date(),
          confidence: 'low',
          disclaimer: 'There was a technical issue. If this persists, please contact support directly.'
        }
        setMessages(prev => [...prev, errorMessage])
      }
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'agent',
        content: 'I apologize, but I am currently unable to connect. Please check your internet connection and try again.',
        timestamp: new Date(),
        confidence: 'low',
        disclaimer: 'Connection error. Please try again later.'
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleFeedback = (messageId: string, positive: boolean) => {
    setMessages(prev => prev.map(msg =>
      msg.id === messageId
        ? { ...msg, feedbackGiven: true }
        : msg
    ))
    // In a real app, you'd send feedback to your backend here
    console.log(`Feedback for message ${messageId}: ${positive ? 'positive' : 'negative'}`)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Demo page content */}
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl font-bold text-gray-900 mb-6">
            Customer Support Chat Widget
          </h1>
          <p className="text-xl text-gray-700 mb-4">
            Intercom-style support chat powered by AI
          </p>
          <p className="text-gray-600 mb-8">
            Click the chat icon in the bottom-right corner to start a conversation
          </p>

          <div className="bg-white rounded-lg shadow-lg p-8 text-left">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">Features</h2>
            <ul className="space-y-3 text-gray-700">
              <li className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <div className="w-2 h-2 bg-blue-600 rounded-full" />
                </div>
                <div>
                  <strong>AI-Powered Responses:</strong> Get instant answers from our knowledge base
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <div className="w-2 h-2 bg-blue-600 rounded-full" />
                </div>
                <div>
                  <strong>Confidence Indicators:</strong> See how confident the AI is in its responses
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <div className="w-2 h-2 bg-blue-600 rounded-full" />
                </div>
                <div>
                  <strong>Quick Actions:</strong> Suggested follow-up actions for common tasks
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <div className="w-2 h-2 bg-blue-600 rounded-full" />
                </div>
                <div>
                  <strong>Feedback System:</strong> Rate responses to help improve accuracy
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <div className="w-2 h-2 bg-blue-600 rounded-full" />
                </div>
                <div>
                  <strong>Conversation Memory:</strong> Context-aware responses across the chat session
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Chat Widget - Fixed Position */}
      <div className="fixed bottom-6 right-6 z-50">
        {!isOpen ? (
          // Collapsed state - circular button
          <Button
            onClick={() => setIsOpen(true)}
            className="w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-700 shadow-2xl transition-all duration-300 hover:scale-110"
            size="icon"
          >
            <MessageCircle className="w-6 h-6 text-white" />
          </Button>
        ) : (
          // Expanded state - chat interface
          <Card className="w-[400px] h-[600px] shadow-2xl flex flex-col animate-in slide-in-from-bottom-5 duration-300">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-3 rounded-t-lg flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm">Support</h3>
                  <p className="text-xs text-blue-100">We typically reply instantly</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-white hover:bg-white/20"
                  onClick={() => setIsOpen(false)}
                >
                  <Minus className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-white hover:bg-white/20"
                  onClick={() => setIsOpen(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Messages area */}
            <ScrollArea ref={scrollAreaRef} className="flex-1 px-4 py-4 bg-white">
              <div className="space-y-1">
                {messages.map((message) => (
                  <ChatBubble
                    key={message.id}
                    message={message}
                    onFeedback={handleFeedback}
                  />
                ))}
                {loading && <TypingIndicator />}
              </div>
            </ScrollArea>

            <Separator />

            {/* Input section */}
            <div className="p-4 bg-gray-50 rounded-b-lg">
              <div className="flex gap-2">
                <Input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type your question..."
                  className="flex-1 bg-white border-gray-300 focus-visible:ring-blue-500"
                  maxLength={500}
                  disabled={loading}
                />
                <Button
                  onClick={handleSend}
                  disabled={!input.trim() || loading}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                  size="icon"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-xs text-gray-500 mt-2 text-center">
                Press Enter to send, Shift+Enter for new line
              </p>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}
