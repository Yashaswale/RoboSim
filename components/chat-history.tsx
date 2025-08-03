"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  MessageSquare,
  Plus,
  MoreHorizontal,
  Edit2,
  Trash2,
  Check,
  X,
  ChevronLeft,
  Search,
  Calendar,
} from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import type { ChatSession } from "@/types/chat"

interface ChatHistoryProps {
  sessions: ChatSession[]
  activeChatId: string
  onNewChat: () => void
  onChatSelect: (chatId: string) => void
  onChatUpdate: (chatId: string, updates: Partial<ChatSession>) => void
  onChatDelete: (chatId: string) => void
  onToggleHistory: () => void
}

export default function ChatHistory({
  sessions,
  activeChatId,
  onNewChat,
  onChatSelect,
  onChatUpdate,
  onChatDelete,
  onToggleHistory,
}: ChatHistoryProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState("")
  const [searchQuery, setSearchQuery] = useState("")

  const handleStartEdit = (session: ChatSession) => {
    setEditingId(session.id)
    setEditTitle(session.title)
  }

  const handleSaveEdit = () => {
    if (editingId && editTitle.trim()) {
      onChatUpdate(editingId, { title: editTitle.trim() })
    }
    setEditingId(null)
    setEditTitle("")
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditTitle("")
  }

  const filteredSessions = sessions.filter(
    (session) =>
      session.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      session.parameters.model.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const groupedSessions = filteredSessions.reduce(
    (groups, session) => {
      const today = new Date()
      const sessionDate = new Date(session.timestamp)
      const diffTime = today.getTime() - sessionDate.getTime()
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))

      let group: string
      if (diffDays === 0) {
        group = "Today"
      } else if (diffDays === 1) {
        group = "Yesterday"
      } else if (diffDays <= 7) {
        group = "Last 7 days"
      } else if (diffDays <= 30) {
        group = "Last 30 days"
      } else {
        group = "Older"
      }

      if (!groups[group]) {
        groups[group] = []
      }
      groups[group].push(session)
      return groups
    },
    {} as Record<string, ChatSession[]>,
  )

  const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200/50">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-900">Chat History</h3>
          <Button variant="ghost" size="sm" onClick={onToggleHistory} className="h-8 w-8 p-0">
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </div>

        <Button
          onClick={onNewChat}
          className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
          size="sm"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Chat
        </Button>
      </div>

      {/* Search */}
      <div className="p-4 border-b border-gray-200/50">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search chats..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 text-sm"
          />
        </div>
      </div>

      {/* Chat Sessions */}
      <ScrollArea className="flex-1">
        <div className="p-2">
          {Object.entries(groupedSessions).map(([group, groupSessions]) => (
            <div key={group} className="mb-4">
              <div className="flex items-center gap-2 px-2 py-1 mb-2">
                <Calendar className="h-3 w-3 text-gray-400" />
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">{group}</span>
              </div>

              <div className="space-y-1">
                {groupSessions.map((session) => (
                  <div
                    key={session.id}
                    className={`group relative rounded-lg p-3 cursor-pointer transition-all duration-200 ${
                      session.id === activeChatId
                        ? "bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200"
                        : "hover:bg-gray-50 border border-transparent"
                    }`}
                    onClick={() => onChatSelect(session.id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        {editingId === session.id ? (
                          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                            <Input
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="h-6 text-sm"
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleSaveEdit()
                                if (e.key === "Escape") handleCancelEdit()
                              }}
                              autoFocus
                            />
                            <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={handleSaveEdit}>
                              <Check className="h-3 w-3" />
                            </Button>
                            <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={handleCancelEdit}>
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2 mb-1">
                              <MessageSquare className="h-3 w-3 text-gray-400 flex-shrink-0" />
                              <h4 className="text-sm font-medium text-gray-900 truncate">{session.title}</h4>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <span>{session.parameters.model}</span>
                              <span>•</span>
                              <span>{session.parameters.joints} DOF</span>
                              <span>•</span>
                              <span>{formatTime(new Date(session.timestamp))}</span>
                            </div>
                            <div className="text-xs text-gray-400 mt-1">{session.messages.length} messages</div>
                          </>
                        )}
                      </div>

                      {editingId !== session.id && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <MoreHorizontal className="h-3 w-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-32">
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation()
                                handleStartEdit(session)
                              }}
                            >
                              <Edit2 className="h-3 w-3 mr-2" />
                              Rename
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation()
                                onChatDelete(session.id)
                              }}
                              className="text-red-600"
                            >
                              <Trash2 className="h-3 w-3 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {filteredSessions.length === 0 && (
            <div className="text-center py-8">
              <MessageSquare className="h-8 w-8 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-500">{searchQuery ? "No chats found" : "No chat history yet"}</p>
              {!searchQuery && (
                <Button variant="outline" size="sm" onClick={onNewChat} className="mt-2 bg-transparent">
                  Start your first chat
                </Button>
              )}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
