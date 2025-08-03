"use client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Settings, BotIcon as Robot, Ruler } from "lucide-react"
import type { RobotParameters } from "@/types/robot"

interface ParameterPanelProps {
  parameters: RobotParameters
  onParameterChange: (params: Partial<RobotParameters>) => void
}

export default function ParameterPanel({ parameters, onParameterChange }: ParameterPanelProps) {
  const robotModels = [
    { value: "UR5", label: "Universal Robots UR5", joints: 6 },
    { value: "UR10", label: "Universal Robots UR10", joints: 6 },
    { value: "KUKA_KR6", label: "KUKA KR6 R900", joints: 6 },
    { value: "ABB_IRB120", label: "ABB IRB 120", joints: 6 },
    { value: "FANUC_LR_MATE", label: "FANUC LR Mate 200iD", joints: 6 },
    { value: "CUSTOM", label: "Custom Configuration", joints: 6 },
  ]

  const handleModelChange = (model: string) => {
    const selectedModel = robotModels.find((m) => m.value === model)
    if (selectedModel) {
      onParameterChange({
        model,
        joints: selectedModel.joints,
      })
    }
  }

  const handleJointLimitChange = (jointIndex: number, type: "min" | "max", value: number) => {
    const newLimits = [...parameters.jointLimits]
    newLimits[jointIndex] = { ...newLimits[jointIndex], [type]: value }
    onParameterChange({ jointLimits: newLimits })
  }

  const handleLinkLengthChange = (index: number, value: number) => {
    const newLengths = [...parameters.linkLengths]
    newLengths[index] = value / 1000 // Convert mm to meters
    onParameterChange({ linkLengths: newLengths })
  }

  return (
    <div className="w-80 bg-white/90 backdrop-blur-sm border-r border-gray-200/50 overflow-y-auto shadow-lg p-4 space-y-4">
      {/* Robot Model Selection */}
      <Card className="bg-white/80 backdrop-blur-sm border-gray-200/50 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Robot className="h-5 w-5" />
            Robot Model
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="model">Select Model</Label>
            <Select value={parameters.model} onValueChange={handleModelChange}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {robotModels.map((model) => (
                  <SelectItem key={model.value} value={model.value}>
                    {model.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="joints">Joints (DOF)</Label>
              <Input
                id="joints"
                type="number"
                value={parameters.joints}
                onChange={(e) => onParameterChange({ joints: Number.parseInt(e.target.value) })}
                min={3}
                max={7}
              />
            </div>
            <div>
              <Label htmlFor="baseHeight">Base Height (m)</Label>
              <Input
                id="baseHeight"
                type="number"
                step="0.01"
                value={parameters.baseHeight}
                onChange={(e) => onParameterChange({ baseHeight: Number.parseFloat(e.target.value) })}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Physical Specifications */}
      <Card className="bg-white/80 backdrop-blur-sm border-gray-200/50 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Ruler className="h-5 w-5" />
            Physical Specs
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="payload">Payload (kg)</Label>
              <Input
                id="payload"
                type="number"
                step="0.1"
                value={parameters.payload}
                onChange={(e) => onParameterChange({ payload: Number.parseFloat(e.target.value) })}
              />
            </div>
            <div>
              <Label htmlFor="reach">Reach (mm)</Label>
              <Input
                id="reach"
                type="number"
                value={parameters.reach}
                onChange={(e) => onParameterChange({ reach: Number.parseInt(e.target.value) })}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="repeatability">Repeatability (mm)</Label>
            <Input
              id="repeatability"
              type="number"
              step="0.01"
              value={parameters.repeatability}
              onChange={(e) => onParameterChange({ repeatability: Number.parseFloat(e.target.value) })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Link Lengths */}
      <Card className="bg-white/80 backdrop-blur-sm border-gray-200/50 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Link Lengths</CardTitle>
          <CardDescription>Configure the length of each arm segment (mm)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {parameters.linkLengths.map((length, index) => (
            <div key={index}>
              <Label htmlFor={`link-${index}`}>Link {index + 1}</Label>
              <Input
                id={`link-${index}`}
                type="number"
                value={Math.round(length * 1000)}
                onChange={(e) => handleLinkLengthChange(index, Number.parseInt(e.target.value))}
                placeholder="Length in mm"
              />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Joint Limits */}
      <Card className="bg-white/80 backdrop-blur-sm border-gray-200/50 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Joint Limits</CardTitle>
          <CardDescription>Set rotation limits for each joint (degrees)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {parameters.jointLimits.map((limit, index) => (
            <div key={index} className="space-y-2">
              <Label>Joint {index + 1}</Label>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor={`joint-${index}-min`} className="text-xs">
                    Min
                  </Label>
                  <Input
                    id={`joint-${index}-min`}
                    type="number"
                    value={limit.min}
                    onChange={(e) => handleJointLimitChange(index, "min", Number.parseInt(e.target.value))}
                    className="text-xs"
                  />
                </div>
                <div>
                  <Label htmlFor={`joint-${index}-max`} className="text-xs">
                    Max
                  </Label>
                  <Input
                    id={`joint-${index}-max`}
                    type="number"
                    value={limit.max}
                    onChange={(e) => handleJointLimitChange(index, "max", Number.parseInt(e.target.value))}
                    className="text-xs"
                  />
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card className="bg-white/80 backdrop-blur-sm border-gray-200/50 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Settings className="h-5 w-5" />
            Quick Actions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Button variant="outline" className="w-full justify-start bg-transparent">
            Load Preset Configuration
          </Button>
          <Button variant="outline" className="w-full justify-start bg-transparent">
            Save Current Setup
          </Button>
          <Button variant="outline" className="w-full justify-start bg-transparent">
            Reset to Defaults
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
