export interface Message {
  id: string
  type: "user" | "assistant" | "system"
  content: string
  timestamp: Date
  hasCode?: boolean
  code?: string
  parameters?: import("./robot").RobotParameters
}

export interface ChatSession {
  id: string
  title: string
  timestamp: Date
  messages: Message[]
  parameters: import("./robot").RobotParameters
}
