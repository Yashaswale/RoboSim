"use client"

import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import ParameterPanel from "@/components/parameter-panel"
import ChatInterface from "@/components/chat-interface"
import CodeEditor from "@/components/code-editor"
import SimulationViewer from "@/components/simulation-viewer"
import ChatHistory from "@/components/chat-history"
import type { RobotParameters } from "@/types/robot"
import type { ChatSession } from "@/types/chat"

export default function RoboticArmSimulator() {
  const [parameters, setParameters] = useState<RobotParameters>({
    model: "UR5",
    joints: 6,
    baseHeight: 0.1,
    linkLengths: [0.425, 0.392, 0.109, 0.093, 0.082],
    jointLimits: [
      { min: -360, max: 360 },
      { min: -360, max: 360 },
      { min: -360, max: 360 },
      { min: -360, max: 360 },
      { min: -360, max: 360 },
      { min: -360, max: 360 },
    ],
    payload: 5.0,
    reach: 850,
    repeatability: 0.1,
  })

  const [generatedCode, setGeneratedCode] = useState("")
  const [activeTab, setActiveTab] = useState("chat")
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([
    {
      id: "1",
      title: "New Robot Configuration",
      timestamp: new Date(),
      messages: [],
      parameters: parameters,
    },
  ])
  const [activeChatId, setActiveChatId] = useState("1")
  const [showChatHistory, setShowChatHistory] = useState(true)

  const handleParameterChange = (newParams: Partial<RobotParameters>) => {
    const updatedParams = { ...parameters, ...newParams }
    setParameters(updatedParams)

    // Update the active chat session's parameters
    setChatSessions((prev) =>
      prev.map((session) => (session.id === activeChatId ? { ...session, parameters: updatedParams } : session)),
    )
  }

  const handleCodeGenerated = (code: string) => {
    setGeneratedCode(code)
    setActiveTab("code")
  }

  const handleNewChat = () => {
    const newChat: ChatSession = {
      id: Date.now().toString(),
      title: `${parameters.model} Session`,
      timestamp: new Date(),
      messages: [],
      parameters: { ...parameters },
    }
    setChatSessions((prev) => [newChat, ...prev])
    setActiveChatId(newChat.id)
    setActiveTab("chat")
  }

  const handleChatSelect = (chatId: string) => {
    const selectedChat = chatSessions.find((chat) => chat.id === chatId)
    if (selectedChat) {
      setActiveChatId(chatId)
      setParameters(selectedChat.parameters)
      setActiveTab("chat")
    }
  }

  const handleChatUpdate = (chatId: string, updates: Partial<ChatSession>) => {
    setChatSessions((prev) => prev.map((session) => (session.id === chatId ? { ...session, ...updates } : session)))
  }

  const handleChatDelete = (chatId: string) => {
    setChatSessions((prev) => prev.filter((session) => session.id !== chatId))
    if (activeChatId === chatId) {
      const remainingSessions = chatSessions.filter((session) => session.id !== chatId)
      if (remainingSessions.length > 0) {
        setActiveChatId(remainingSessions[0].id)
        setParameters(remainingSessions[0].parameters)
      } else {
        handleNewChat()
      }
    }
  }

  const activeChat = chatSessions.find((chat) => chat.id === activeChatId)

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200/50 px-6 py-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Robotic Arm Simulator</h1>
            <p className="text-gray-600">Configure, program, and simulate robotic arm movements</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">Model: {parameters.model}</Badge>
            <Badge variant="outline">{parameters.joints} DOF</Badge>
          </div>
        </div>
      </header>

      <div className="flex h-[calc(100vh-80px)] bg-gradient-to-br from-slate-50 to-blue-50">
        {/* Chat History Sidebar */}
        {showChatHistory && (
          <div className="w-64 bg-white/90 backdrop-blur-sm border-r border-gray-200/50 shadow-lg">
            <ChatHistory
              sessions={chatSessions}
              activeChatId={activeChatId}
              onNewChat={handleNewChat}
              onChatSelect={handleChatSelect}
              onChatUpdate={handleChatUpdate}
              onChatDelete={handleChatDelete}
              onToggleHistory={() => setShowChatHistory(false)}
            />
          </div>
        )}

        {/* Left Sidebar - Parameters */}
        <div className="w-80 bg-white border-r border-gray-200 overflow-y-auto">
          <ParameterPanel parameters={parameters} onParameterChange={handleParameterChange} />
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
            <div className="border-b border-gray-200 px-6 py-2 flex items-center justify-between">
              <TabsList className="grid w-full max-w-md grid-cols-3">
                <TabsTrigger value="chat">Chat & Tasks</TabsTrigger>
                <TabsTrigger value="code">Generated Code</TabsTrigger>
                <TabsTrigger value="simulation">Simulation</TabsTrigger>
              </TabsList>

              {!showChatHistory && (
                <button
                  onClick={() => setShowChatHistory(true)}
                  className="text-sm text-gray-600 hover:text-gray-900 flex items-center gap-1"
                >
                  Show Chat History
                </button>
              )}
            </div>

            <div className="flex-1 overflow-hidden">
              <TabsContent value="chat" className="h-full m-0">
                <ChatInterface
                  parameters={parameters}
                  onCodeGenerated={handleCodeGenerated}
                  chatSession={activeChat}
                  onChatUpdate={(updates) => handleChatUpdate(activeChatId, updates)}
                />
              </TabsContent>

              <TabsContent value="code" className="h-full m-0">
                <CodeEditor code={generatedCode} parameters={parameters} />
              </TabsContent>

              <TabsContent value="simulation" className="h-full m-0">
                <SimulationViewer parameters={parameters} code={generatedCode} />
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
