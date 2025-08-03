"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Send, Bot, User, Settings, Info } from "lucide-react"
import type { RobotParameters } from "@/types/robot"

interface Message {
  id: string
  type: "user" | "assistant" | "system"
  content: string
  timestamp: Date
  hasCode?: boolean
  code?: string
  parameters?: RobotParameters
}

interface ChatSession {
  id: string
  title?: string
  messages: Message[]
  timestamp?: Date
}

interface ChatInterfaceProps {
  parameters: RobotParameters
  onCodeGenerated: (code: string) => void
  chatSession?: ChatSession
  onChatUpdate: (updates: Partial<ChatSession>) => void
}

export default function ChatInterface({ parameters, onCodeGenerated, chatSession, onChatUpdate }: ChatInterfaceProps) {
  const messages = chatSession?.messages || []
  const [inputValue, setInputValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [lastParameters, setLastParameters] = useState<RobotParameters>(parameters)
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight
    }
  }, [messages])

  // Check for parameter changes and add system message
  useEffect(() => {
    const hasChanged = JSON.stringify(parameters) !== JSON.stringify(lastParameters)

    if (hasChanged) {
      const changedFields = []

      if (parameters.model !== lastParameters.model) {
        changedFields.push(`Model: ${lastParameters.model} → ${parameters.model}`)
      }
      if (parameters.joints !== lastParameters.joints) {
        changedFields.push(`Joints: ${lastParameters.joints} → ${parameters.joints}`)
      }
      if (parameters.payload !== lastParameters.payload) {
        changedFields.push(`Payload: ${lastParameters.payload}kg → ${parameters.payload}kg`)
      }
      if (parameters.reach !== lastParameters.reach) {
        changedFields.push(`Reach: ${lastParameters.reach}mm → ${parameters.reach}mm`)
      }
      if (JSON.stringify(parameters.linkLengths) !== JSON.stringify(lastParameters.linkLengths)) {
        changedFields.push(`Link lengths updated`)
      }
      if (JSON.stringify(parameters.jointLimits) !== JSON.stringify(lastParameters.jointLimits)) {
        changedFields.push(`Joint limits updated`)
      }

      if (changedFields.length > 0) {
        const systemMessage: Message = {
          id: `system-${Date.now()}`,
          type: "system",
          content: `Robot configuration updated: ${changedFields.join(", ")}`,
          timestamp: new Date(),
          parameters: { ...parameters },
        }

        updateMessages((prev) => [...prev, systemMessage])
      }

      setLastParameters({ ...parameters })
    }
  }, [parameters, lastParameters])

  const generateContextAwareCode = (task: string, robotParams: RobotParameters): string => {
    const taskLower = task.toLowerCase()
    const linkLengthsStr = robotParams.linkLengths.map((l) => (l * 1000).toFixed(0)).join(", ")
    const jointLimitsStr = robotParams.jointLimits.map((limit) => `[${limit.min}, ${limit.max}]`).join(", ")

    if (taskLower.includes("pick") || taskLower.includes("grab")) {
      return `# Pick and Place Task for ${robotParams.model}
# Robot Configuration:
# - Model: ${robotParams.model}
# - Joints: ${robotParams.joints} DOF
# - Payload: ${robotParams.payload}kg
# - Reach: ${robotParams.reach}mm
# - Link lengths: [${linkLengthsStr}]mm
# - Joint limits: ${jointLimitsStr}°

import robotics_toolbox as rtb
import numpy as np

# Initialize robot model with current configuration
robot = rtb.models.${robotParams.model}()

# Validate payload capacity
MAX_PAYLOAD = ${robotParams.payload}  # kg
object_weight = 2.0  # kg (adjust based on your object)

if object_weight > MAX_PAYLOAD:
    print(f"Warning: Object weight ({object_weight}kg) exceeds robot payload ({MAX_PAYLOAD}kg)")

# Define pick position (within reach: ${robotParams.reach}mm)
pick_pos = [0.3, 0.2, 0.1]  # x, y, z coordinates (meters)
pick_orientation = [0, 0, 0]  # roll, pitch, yaw

# Define place position  
place_pos = [0.5, -0.2, 0.1]
place_orientation = [0, 0, 0]

# Validate positions are within reach
def validate_position(pos, max_reach_m):
    distance = np.sqrt(pos[0]**2 + pos[1]**2 + pos[2]**2)
    max_reach_m = ${robotParams.reach / 1000}  # Convert mm to m
    if distance > max_reach_m:
        print(f"Warning: Position {pos} is {distance:.3f}m from base, max reach is {max_reach_m:.3f}m")
        return False
    return True

validate_position(pick_pos, ${robotParams.reach / 1000})
validate_position(place_pos, ${robotParams.reach / 1000})

# Calculate inverse kinematics
pick_joints = robot.ikine_LM(rtb.SE3.Trans(pick_pos) * rtb.SE3.RPY(pick_orientation))
place_joints = robot.ikine_LM(rtb.SE3.Trans(place_pos) * rtb.SE3.RPY(place_orientation))

# Validate joint limits
def validate_joint_angles(joint_angles, limits):
    for i, (angle, limit) in enumerate(zip(joint_angles, limits)):
        angle_deg = np.degrees(angle)
        if angle_deg < limit['min'] or angle_deg > limit['max']:
            print(f"Warning: Joint {i+1} angle {angle_deg:.1f}° exceeds limits [{limit['min']}, {limit['max']}]°")

joint_limits = ${JSON.stringify(robotParams.jointLimits)}
if pick_joints.success:
    validate_joint_angles(pick_joints.q, joint_limits)
if place_joints.success:
    validate_joint_angles(place_joints.q, joint_limits)

# Execute motion
def pick_and_place():
    if not pick_joints.success or not place_joints.success:
        print("Error: Cannot reach target positions")
        return
    
    # Move to pick position
    print("Moving to pick position...")
    robot.move_joints(pick_joints.q)
    
    # Activate gripper
    print("Activating gripper...")
    robot.gripper_close()
    
    # Move to place position
    print("Moving to place position...")
    robot.move_joints(place_joints.q)
    
    # Release object
    print("Releasing object...")
    robot.gripper_open()
    
    # Return to home position
    print("Returning to home...")
    home_joints = [0] * ${robotParams.joints}
    robot.move_joints(home_joints)
    
    print("Pick and place completed successfully!")

# Execute the task
pick_and_place()`
    } else if (taskLower.includes("circle") || taskLower.includes("circular")) {
      return `# Circular Motion Task for ${robotParams.model}
# Robot Configuration:
# - Model: ${robotParams.model}
# - Joints: ${robotParams.joints} DOF
# - Payload: ${robotParams.payload}kg
# - Reach: ${robotParams.reach}mm
# - Link lengths: [${linkLengthsStr}]mm

import robotics_toolbox as rtb
import numpy as np
import time

# Initialize robot model
robot = rtb.models.${robotParams.model}()

# Define circle parameters (optimized for ${robotParams.model})
center = [0.4, 0.0, 0.2]  # Circle center (meters)
radius = min(0.1, ${robotParams.reach / 1000} * 0.2)  # Radius based on robot reach
num_points = 50  # Number of points on circle

print(f"Generating circular path with radius {radius:.3f}m")
print(f"Robot reach: ${robotParams.reach}mm ({${robotParams.reach / 1000}:.3f}m)")

def circular_motion():
    # Generate circular path
    angles = np.linspace(0, 2*np.pi, num_points)
    path_points = []
    
    for angle in angles:
        x = center[0] + radius * np.cos(angle)
        y = center[1] + radius * np.sin(angle)
        z = center[2]
        
        # Validate each point is within reach
        distance = np.sqrt(x**2 + y**2 + z**2)
        if distance > ${robotParams.reach / 1000}:
            print(f"Warning: Point ({x:.3f}, {y:.3f}, {z:.3f}) exceeds reach")
            continue
            
        path_points.append([x, y, z])
    
    print(f"Generated {len(path_points)} valid path points")
    
    # Execute circular motion
    for i, point in enumerate(path_points):
        # Calculate inverse kinematics
        T = rtb.SE3.Trans(point)
        joint_solution = robot.ikine_LM(T)
        
        if joint_solution.success:
            # Validate joint limits
            valid = True
            for j, angle in enumerate(joint_solution.q):
                angle_deg = np.degrees(angle)
                limit = ${JSON.stringify(robotParams.jointLimits)}[j]
                if angle_deg < limit['min'] or angle_deg > limit['max']:
                    print(f"Point {i}: Joint {j+1} limit exceeded")
                    valid = False
                    break
            
            if valid:
                robot.move_joints(joint_solution.q)
                time.sleep(0.1)  # Smooth motion delay
            else:
                print(f"Skipping point {i} due to joint limits")
        else:
            print(f"Cannot reach point {i}: {point}")
    
    print("Circular motion completed!")

# Execute the task
circular_motion()`
    } else {
      return `# Custom Task for ${robotParams.model}
# Current Robot Configuration:
# - Model: ${robotParams.model}
# - Joints: ${robotParams.joints} DOF
# - Payload: ${robotParams.payload}kg
# - Reach: ${robotParams.reach}mm
# - Repeatability: ${robotParams.repeatability}mm
# - Link lengths: [${linkLengthsStr}]mm
# - Joint limits: ${jointLimitsStr}°

import robotics_toolbox as rtb
import numpy as np

# Initialize robot model
robot = rtb.models.${robotParams.model}()

# Define task parameters (customized for your robot)
target_position = [0.4, 0.3, 0.2]  # Target coordinates (meters)
target_orientation = [0, 0, 0]  # Target orientation (roll, pitch, yaw)

# Validate target is within robot capabilities
max_reach = ${robotParams.reach / 1000}  # Convert mm to meters
target_distance = np.sqrt(sum(pos**2 for pos in target_position))

print(f"Target distance: {target_distance:.3f}m")
print(f"Robot max reach: {max_reach:.3f}m")
print(f"Robot repeatability: ±${robotParams.repeatability}mm")

def execute_task():
    if target_distance > max_reach:
        print(f"Error: Target position is beyond robot reach!")
        print(f"Consider moving target closer or using a robot with longer reach.")
        return False
    
    # Calculate inverse kinematics
    T = rtb.SE3.Trans(target_position) * rtb.SE3.RPY(target_orientation)
    joint_solution = robot.ikine_LM(T)
    
    if joint_solution.success:
        # Validate all joint angles are within limits
        joint_limits = ${JSON.stringify(robotParams.jointLimits)}
        valid_solution = True
        
        for i, angle in enumerate(joint_solution.q):
            angle_deg = np.degrees(angle)
            limit = joint_limits[i]
            
            if angle_deg < limit['min'] or angle_deg > limit['max']:
                print(f"Joint {i+1}: {angle_deg:.1f}° exceeds limit [{limit['min']}, {limit['max']}]°")
                valid_solution = False
        
        if valid_solution:
            print("Moving to target position...")
            robot.move_joints(joint_solution.q)
            print("Task completed successfully!")
            
            # Display final joint angles
            for i, angle in enumerate(joint_solution.q):
                print(f"Joint {i+1}: {np.degrees(angle):.1f}°")
                
            return True
        else:
            print("Cannot execute: Joint limits exceeded")
            return False
    else:
        print("Cannot reach target position - no valid inverse kinematics solution")
        return False

# Execute the task
success = execute_task()
if success:
    print(f"Task executed within ±${robotParams.repeatability}mm repeatability")
else:
    print("Task failed - consider adjusting target position or robot configuration")`
    }
  }

  const updateMessages = (newMessages: Message[]) => {
    onChatUpdate({
      messages: newMessages,
      timestamp: new Date(),
    })
  }

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      content: inputValue,
      timestamp: new Date(),
      parameters: { ...parameters },
    }

    updateMessages([...messages, userMessage])
    setInputValue("")
    setIsLoading(true)

    // Auto-generate title for new chats
    if (messages.length === 0) {
      const title = inputValue.length > 30 ? inputValue.substring(0, 30) + "..." : inputValue
      onChatUpdate({ title })
    }

    // Simulate AI response delay
    setTimeout(() => {
      const code = generateContextAwareCode(inputValue, parameters)
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: "assistant",
        content: `I'll create code specifically for your ${parameters.model} configuration. Based on your current setup with ${parameters.joints} joints, ${parameters.payload}kg payload capacity, and ${parameters.reach}mm reach, here's the optimized code:`,
        timestamp: new Date(),
        hasCode: true,
        code: code,
        parameters: { ...parameters },
      }

      updateMessages([...messages, assistantMessage])
      onCodeGenerated(code)
      setIsLoading(false)
    }, 1500)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const formatParameterChange = (params: RobotParameters) => {
    return `Model: ${params.model}, Joints: ${params.joints}, Payload: ${params.payload}kg, Reach: ${params.reach}mm`
  }

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-white to-blue-50/50">
      {/* Chat Header */}
      <div className="p-4 border-b border-gray-200/50 bg-white/80 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold">AI Programming Assistant</h3>
            <p className="text-sm text-gray-600">Describe your robotic arm task and get context-aware code</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{parameters.model} Ready</Badge>
            <Badge variant="outline" className="text-xs">
              {parameters.joints} DOF | {parameters.payload}kg | {parameters.reach}mm
            </Badge>
          </div>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.type === "user" ? "justify-end" : message.type === "system" ? "justify-center" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-lg p-3 ${
                  message.type === "user"
                    ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg"
                    : message.type === "system"
                      ? "bg-amber-50 border border-amber-200 text-amber-800 text-sm max-w-[90%]"
                      : "bg-white/90 backdrop-blur-sm text-gray-900 shadow-sm border border-gray-200/50"
                }`}
              >
                <div className="flex items-start gap-2">
                  {message.type === "assistant" && <Bot className="h-4 w-4 mt-0.5 flex-shrink-0" />}
                  {message.type === "user" && <User className="h-4 w-4 mt-0.5 flex-shrink-0" />}
                  {message.type === "system" && <Settings className="h-4 w-4 mt-0.5 flex-shrink-0" />}
                  <div className="flex-1">
                    <p className="text-sm">{message.content}</p>
                    {message.hasCode && message.code && (
                      <div className="mt-3 p-3 bg-gray-900 rounded text-green-400 text-xs font-mono overflow-x-auto max-h-96 overflow-y-auto">
                        <pre>{message.code}</pre>
                      </div>
                    )}
                    {message.parameters && message.type !== "system" && (
                      <div className="mt-2 text-xs opacity-70 flex items-center gap-1">
                        <Info className="h-3 w-3" />
                        <span>{formatParameterChange(message.parameters)}</span>
                      </div>
                    )}
                    <p className="text-xs opacity-70 mt-1">{message.timestamp.toLocaleTimeString()}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-gray-100 rounded-lg p-3 max-w-[80%]">
                <div className="flex items-center gap-2">
                  <Bot className="h-4 w-4" />
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div
                      className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: "0.1s" }}
                    ></div>
                    <div
                      className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: "0.2s" }}
                    ></div>
                  </div>
                  <span className="text-sm text-gray-600">Analyzing {parameters.model} configuration...</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Current Configuration Display */}
      <div className="px-4 py-2 border-t border-gray-200/50 bg-blue-50/50">
        <div className="text-xs text-gray-600 flex items-center gap-2">
          <Settings className="h-3 w-3" />
          <span>Current Config:</span>
          <Badge variant="outline" className="text-xs">
            {parameters.model}
          </Badge>
          <Badge variant="outline" className="text-xs">
            {parameters.joints} DOF
          </Badge>
          <Badge variant="outline" className="text-xs">
            {parameters.payload}kg
          </Badge>
          <Badge variant="outline" className="text-xs">
            {parameters.reach}mm
          </Badge>
        </div>
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-gray-200/50 bg-white/80 backdrop-blur-sm">
        <div className="flex gap-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={`Describe a task for your ${parameters.model} (${parameters.joints} DOF, ${parameters.payload}kg payload)...`}
            className="flex-1"
            disabled={isLoading}
          />
          <Button onClick={handleSendMessage} disabled={!inputValue.trim() || isLoading} size="icon">
            <Send className="h-4 w-4" />
          </Button>
        </div>

        {/* Quick Task Suggestions */}
        <div className="flex flex-wrap gap-2 mt-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              setInputValue(
                `Pick up a ${Math.min(parameters.payload * 0.4, 2).toFixed(1)}kg object and place it within ${(parameters.reach * 0.8).toFixed(0)}mm reach`,
              )
            }
            disabled={isLoading}
          >
            Smart Pick & Place
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              setInputValue(`Draw a circle with ${(parameters.reach * 0.2).toFixed(0)}mm radius using the end effector`)
            }
            disabled={isLoading}
          >
            Optimized Circle
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setInputValue(`Move to home position safely within joint limits`)}
            disabled={isLoading}
          >
            Safe Home
          </Button>
        </div>
      </div>
    </div>
  )
}
