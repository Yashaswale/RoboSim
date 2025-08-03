export interface JointLimit {
  min: number
  max: number
}

export interface RobotParameters {
  model: string
  joints: number
  baseHeight: number
  linkLengths: number[]
  jointLimits: JointLimit[]
  payload: number
  reach: number
  repeatability: number
}
