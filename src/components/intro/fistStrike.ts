import { MathUtils, Quaternion, Vector3, type Object3D } from 'three'

const SCREEN_NORMAL = new Vector3(0, 0, 1)
const WORLD_UP = new Vector3(0, 1, 0)

const GUARD_POSITIONS = {
  Left: [-0.337, -0.167, 0.103],
  Right: [0.339, 0.184, -0.114],
} as const

type FistAim = { point: Vector3; weight: number }
type ArmSwing = { shoulderOffset: number; wristOffset: number; coil: number; arc: number }

function makeJoint(bone: Object3D, end: Object3D) {
  const parent = bone.parent!
  const rest = bone.quaternion.clone()
  const restWorld = bone.getWorldQuaternion(new Quaternion())
  const restDirection = end.getWorldPosition(new Vector3())
    .sub(bone.getWorldPosition(new Vector3())).normalize()
  const rotation = new Quaternion()
  const twist = new Quaternion()
  const parentWorld = new Quaternion()

  return {
    aim(direction: Vector3, roll = 0) {
      rotation.setFromUnitVectors(restDirection, direction).multiply(restWorld)
      rotation.premultiply(twist.setFromAxisAngle(direction, roll))
      parent.getWorldQuaternion(parentWorld)
      bone.quaternion.copy(parentWorld.invert().multiply(rotation))
    },
    restore() {
      bone.quaternion.copy(rest)
    },
  }
}

function makeArm(model: Object3D, name: 'Left' | 'Right', side: -1 | 1) {
  const shoulder = model.getObjectByName(`${name}Shoulder`)
  const upperArm = model.getObjectByName(`${name}Arm`)
  const forearm = model.getObjectByName(`${name}ForeArm_`)
  const hand = model.getObjectByName(`${name}Hand`)
  const middleKnuckle = hand?.getObjectByName(`${name}HandMiddle1`)
  if (!shoulder?.parent || !upperArm || !forearm || !hand) return

  const shoulderParent = shoulder.parent
  const shoulderRest = shoulder.position.clone()
  const shoulderRestRotation = shoulder.quaternion.clone()
  const shoulderTurnAxis = WORLD_UP.clone().applyQuaternion(shoulderParent.getWorldQuaternion(new Quaternion()).invert())
  const shoulderTurn = new Quaternion()
  const origin = upperArm.getWorldPosition(new Vector3())
  const upperArmOffset = origin.clone().sub(shoulder.getWorldPosition(new Vector3()))
  const restElbow = forearm.getWorldPosition(new Vector3())
  const upperLength = origin.distanceTo(restElbow)
  const forearmLength = restElbow.distanceTo(hand.getWorldPosition(new Vector3()))
  const upperJoint = makeJoint(upperArm, forearm)
  const elbowJoint = makeJoint(forearm, hand)
  const wristRest = hand.quaternion.clone()
  const wristBendAxis = SCREEN_NORMAL.clone().applyQuaternion(hand.getWorldQuaternion(new Quaternion()).invert())
  const wristBend = new Quaternion()
  const handForward = middleKnuckle && hand.worldToLocal(middleKnuckle.getWorldPosition(new Vector3())).normalize()
  const aimDirection = new Vector3()
  const inverseWrist = new Quaternion()
  const targetTurn = new Quaternion()
  const wristTurn = new Quaternion()

  const bendPreference = new Vector3()
  const elbowOffset = new Vector3()
  const shoulderPosition = new Vector3()
  const direction = new Vector3()
  const upperDirection = new Vector3()
  const forearmDirection = new Vector3()
  const guard = new Vector3(...GUARD_POSITIONS[name])

  return {
    pose(breath: number, shoulderX: number, idleSway: number, swing: ArmSwing, pointer?: Vector3, weight = 0) {
      const { shoulderOffset, wristOffset, coil, arc } = swing
      const turnAngle = side * 0.48 * coil
      origin.set(
        side * (shoulderX + shoulderOffset + 0.035 * coil),
        side * (0.178 + 0.028 * coil + 0.004 * breath) + idleSway * 0.003,
        -side * 0.054 - 0.145 * coil + 0.035 * arc,
      )
      shoulder.quaternion.copy(shoulderRestRotation)
        .premultiply(shoulderTurn.setFromAxisAngle(shoulderTurnAxis, turnAngle))
      shoulderPosition.copy(upperArmOffset).applyAxisAngle(WORLD_UP, turnAngle).negate().add(origin)
      shoulder.position.copy(shoulderParent.worldToLocal(shoulderPosition))

      direction.copy(guard)
      direction.x += side * (0.005 * breath + wristOffset)
      direction.y += side * (0.052 * coil - 0.018 * arc) + idleSway * 0.008
      direction.z += -0.19 * coil + 0.053 * arc + idleSway * 0.004
      if (pointer && weight > 0) {
        direction.y += weight * MathUtils.clamp((pointer.y - direction.y) * 0.075, -0.032, 0.032)
        direction.z += weight * 0.014
      }
      direction.sub(origin)

      // Solve the two rigid segments for the wrist target, leaving a small bend at full reach.
      const reach = Math.min(direction.length(), upperLength + forearmLength - 0.012)
      direction.normalize()
      const along = (upperLength ** 2 - forearmLength ** 2 + reach ** 2) / (2 * reach)
      const bend = Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2))
      bendPreference.set(0, side * (0.32 + 0.46 * coil), -side * 0.9)
      elbowOffset.copy(bendPreference).addScaledVector(direction, -bendPreference.dot(direction))
        .normalize().multiplyScalar(bend).addScaledVector(direction, along)

      upperDirection.copy(elbowOffset).normalize()
      forearmDirection.copy(direction).multiplyScalar(reach).sub(elbowOffset).normalize()
      upperJoint.aim(upperDirection)
      elbowJoint.aim(forearmDirection, side * (-0.05 + 0.29 * coil - 0.055 * arc) + idleSway * 0.016)
      hand.quaternion.copy(wristRest).multiply(
        wristBend.setFromAxisAngle(wristBendAxis, side * (0.07 + 0.16 * coil - 0.04 * arc) + idleSway * 0.026),
      )

      if (pointer && weight > 0 && handForward) {
        // Aim from this wrist in its local space so the two arms turn independently.
        hand.getWorldPosition(aimDirection)
        aimDirection.subVectors(pointer, aimDirection)
          .applyQuaternion(hand.getWorldQuaternion(inverseWrist).invert()).normalize()
        targetTurn.setFromUnitVectors(handForward, aimDirection)
        const angle = 2 * Math.acos(MathUtils.clamp(targetTurn.w, 0, 1))
        const amount = weight * Math.min(0.16, 0.14 / Math.max(angle, 0.001))
        hand.quaternion.multiply(wristTurn.identity().slerp(targetTurn, amount))
      }
    },
    restore() {
      shoulder.position.copy(shoulderRest)
      shoulder.quaternion.copy(shoulderRestRotation)
      upperJoint.restore()
      elbowJoint.restore()
      hand.quaternion.copy(wristRest)
    },
  }
}

export const ENTRY_END = 0.76
const EXIT_START = 3.08
export const STRIKE_DURATION = 4

export function createFistStrike(model: Object3D) {
  model.updateWorldMatrix(true, true)
  const left = makeArm(model, 'Left', -1)
  const right = makeArm(model, 'Right', 1)
  if (!left || !right) return

  let previousTime = -1
  let previousHalfWidth = -1
  let previousIdleTime = 0
  let previousIdleWeight = 0
  let previousAimWeight = 0
  const previousAimPoint = new Vector3()
  const swing: ArmSwing = { shoulderOffset: 0, wristOffset: 0, coil: 0, arc: 0 }
  return {
    pose(time: number, halfWidth: number, idleTime: number, idleWeight: number, aim?: FistAim) {
      const aimWeight = aim?.weight ?? 0
      if (time === previousTime && halfWidth === previousHalfWidth
        && idleTime === previousIdleTime && idleWeight === previousIdleWeight
        && aimWeight === previousAimWeight && (!aim || previousAimPoint.equals(aim.point))) return
      previousTime = time
      previousHalfWidth = halfWidth
      previousIdleTime = idleTime
      previousIdleWeight = idleWeight
      previousAimWeight = aimWeight
      if (aim) previousAimPoint.copy(aim.point)

      const idle = MathUtils.clamp(time / 0.52, 0, 1)
      const breath = Math.sin(Math.PI * idle) ** 2
      // The shoulder leads on entry and lags on exit, so the elbow unfolds and folds along the path.
      const shoulderTravel = 1 - MathUtils.smootherstep(time, 0, ENTRY_END - 0.16)
        + MathUtils.smootherstep(time, EXIT_START + 0.16, STRIKE_DURATION)
      const wristTravel = 1 - MathUtils.smootherstep(time, 0.08, ENTRY_END)
        + MathUtils.smootherstep(time, EXIT_START, STRIKE_DURATION)
      const offscreen = Math.max(0, halfWidth - 0.14)
      swing.shoulderOffset = offscreen * shoulderTravel
      swing.wristOffset = offscreen * wristTravel
      swing.coil = shoulderTravel
      swing.arc = Math.sin(wristTravel * Math.PI)
      // Keep the open ends of the upper arms beyond the camera frame.
      const shoulderX = Math.max(0.665, halfWidth + 0.115)
      const follow = aimWeight * (1 - wristTravel)
      const rightShare = aim ? MathUtils.smoothstep(aim.point.x, -0.16, 0.16) : 0
      left.pose(breath, shoulderX, Math.sin(idleTime * 1.65) * idleWeight, swing, aim?.point, follow * (1 - rightShare))
      right.pose(breath, shoulderX, Math.sin(idleTime * 1.42 + 1.55) * idleWeight, swing, aim?.point, follow * rightShare)
    },
    restore() {
      left.restore()
      right.restore()
    },
  }
}
