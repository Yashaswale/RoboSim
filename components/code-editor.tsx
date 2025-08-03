"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Download, Play, Copy, FileCode, Terminal } from "lucide-react"
import type { RobotParameters } from "@/types/robot"

interface CodeEditorProps {
  code: string
  parameters: RobotParameters
}

export default function CodeEditor({ code, parameters }: CodeEditorProps) {
  const [activeLanguage, setActiveLanguage] = useState("python")
  const [executionOutput, setExecutionOutput] = useState("")
  const [isExecuting, setIsExecuting] = useState(false)

  const generateCodeForLanguage = (language: string): string => {
    switch (language) {
      case "python":
        return (
          code ||
          `# Python code for ${parameters.model}
# No code generated yet. Use the chat to generate code for your task.

import robotics_toolbox as rtb
import numpy as np

# Initialize robot model
robot = rtb.models.${parameters.model}()

# Your code will appear here...`
        )

      case "cpp":
        return `// C++ code for ${parameters.model}
#include <iostream>
#include <vector>
#include <cmath>

class RobotArm {
private:
    std::vector<double> joint_angles;
    int num_joints = ${parameters.joints};
    
public:
    RobotArm() : joint_angles(num_joints, 0.0) {}
    
    void moveToPosition(const std::vector<double>& target_joints) {
        joint_angles = target_joints;
        std::cout << "Moving to position..." << std::endl;
    }
    
    void executeTask() {
        // Your task implementation here
        std::cout << "Task executed successfully!" << std::endl;
    }
};

int main() {
    RobotArm robot;
    robot.executeTask();
    return 0;
}`

      case "ros":
        return `#!/usr/bin/env python3
# ROS2 Node for ${parameters.model}

import rclpy
from rclpy.node import Node
from sensor_msgs.msg import JointState
from geometry_msgs.msg import Pose
from trajectory_msgs.msg import JointTrajectory, JointTrajectoryPoint

class RobotArmController(Node):
    def __init__(self):
        super().__init__('robot_arm_controller')
        
        # Publishers
        self.joint_pub = self.create_publisher(
            JointTrajectory, 
            '/joint_trajectory_controller/joint_trajectory', 
            10
        )
        
        # Subscribers
        self.joint_sub = self.create_subscription(
            JointState,
            '/joint_states',
            self.joint_state_callback,
            10
        )
        
        self.current_joints = [0.0] * ${parameters.joints}
        
    def joint_state_callback(self, msg):
        self.current_joints = list(msg.position)
        
    def move_to_joints(self, target_joints, duration=2.0):
        trajectory = JointTrajectory()
        trajectory.joint_names = [f'joint_{i+1}' for i in range(${parameters.joints})]
        
        point = JointTrajectoryPoint()
        point.positions = target_joints
        point.time_from_start.sec = int(duration)
        point.time_from_start.nanosec = int((duration % 1) * 1e9)
        
        trajectory.points = [point]
        self.joint_pub.publish(trajectory)

def main():
    rclpy.init()
    controller = RobotArmController()
    rclpy.spin(controller)
    rclpy.shutdown()

if __name__ == '__main__':
    main()`

      default:
        return code
    }
  }

  const handleExecuteCode = async () => {
    setIsExecuting(true)
    setExecutionOutput("Executing code...\n")

    // Simulate code execution
    setTimeout(() => {
      const mockOutput = `Robot Model: ${parameters.model}
Joints: ${parameters.joints}
Payload: ${parameters.payload}kg
Reach: ${parameters.reach}mm

Initializing robot...
✓ Robot initialized successfully
✓ Joint limits validated
✓ Inverse kinematics solver ready
✓ Motion planning complete
✓ Task executed successfully

Execution completed in 2.34 seconds.`

      setExecutionOutput(mockOutput)
      setIsExecuting(false)
    }, 2000)
  }

  const handleDownloadCode = () => {
    const currentCode = generateCodeForLanguage(activeLanguage)
    const extension = activeLanguage === "cpp" ? "cpp" : "py"
    const filename = `robot_task_${parameters.model.toLowerCase()}.${extension}`

    const blob = new Blob([currentCode], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleCopyCode = async () => {
    const currentCode = generateCodeForLanguage(activeLanguage)
    await navigator.clipboard.writeText(currentCode)
  }

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <div className="p-4 border-b border-gray-200/50 bg-white/80 backdrop-blur-sm shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold flex items-center gap-2">
              <FileCode className="h-5 w-5" />
              Generated Code
            </h3>
            <p className="text-sm text-gray-600">Review, modify, and export your robot code</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">{parameters.model}</Badge>
            <Button variant="outline" size="sm" onClick={handleCopyCode}>
              <Copy className="h-4 w-4 mr-1" />
              Copy
            </Button>
            <Button variant="outline" size="sm" onClick={handleDownloadCode}>
              <Download className="h-4 w-4 mr-1" />
              Export
            </Button>
            <Button size="sm" onClick={handleExecuteCode} disabled={isExecuting}>
              <Play className="h-4 w-4 mr-1" />
              {isExecuting ? "Running..." : "Execute"}
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex">
        {/* Code Area */}
        <div className="flex-1 flex flex-col">
          <Tabs value={activeLanguage} onValueChange={setActiveLanguage} className="flex-1 flex flex-col">
            <div className="border-b border-gray-200 px-4 py-2">
              <TabsList>
                <TabsTrigger value="python">Python</TabsTrigger>
                <TabsTrigger value="cpp">C++</TabsTrigger>
                <TabsTrigger value="ros">ROS2</TabsTrigger>
              </TabsList>
            </div>

            <div className="flex-1">
              <TabsContent value="python" className="h-full m-0">
                <ScrollArea className="h-full">
                  <pre className="p-4 text-sm font-mono bg-gray-900 text-green-400 h-full overflow-auto">
                    <code>{generateCodeForLanguage("python")}</code>
                  </pre>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="cpp" className="h-full m-0">
                <ScrollArea className="h-full">
                  <pre className="p-4 text-sm font-mono bg-gray-900 text-blue-400 h-full overflow-auto">
                    <code>{generateCodeForLanguage("cpp")}</code>
                  </pre>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="ros" className="h-full m-0">
                <ScrollArea className="h-full">
                  <pre className="p-4 text-sm font-mono bg-gray-900 text-purple-400 h-full overflow-auto">
                    <code>{generateCodeForLanguage("ros")}</code>
                  </pre>
                </ScrollArea>
              </TabsContent>
            </div>
          </Tabs>
        </div>

        {/* Output Panel */}
        <div className="w-80 border-l border-gray-200/50 bg-white/90 backdrop-blur-sm flex flex-col shadow-lg">
          <div className="p-3 border-b border-gray-200">
            <h4 className="font-medium flex items-center gap-2">
              <Terminal className="h-4 w-4" />
              Execution Output
            </h4>
          </div>
          <ScrollArea className="flex-1 p-3">
            <pre className="text-sm font-mono whitespace-pre-wrap">
              {executionOutput || 'No output yet. Click "Execute" to run the code.'}
            </pre>
          </ScrollArea>
        </div>
      </div>
    </div>
  )
}
