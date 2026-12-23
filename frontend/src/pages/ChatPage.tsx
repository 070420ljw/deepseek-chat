import { useEffect } from 'react'
import Sidebar from '../components/Sidebar'
import ChatArea from '../components/ChatArea'
import ChatInput from '../components/ChatInput'
import { useChat } from '../store/chat'

export default function ChatPage() {
  const loadSessions = useChat((s) => s.loadSessions)

  useEffect(() => { void loadSessions() }, [loadSessions])

  return (
    <div className="h-full flex">
      <Sidebar />
      <main className="flex-1 flex flex-col min-w-0 bg-white">
        <ChatArea />
        <ChatInput />
      </main>
    </div>
  )
}