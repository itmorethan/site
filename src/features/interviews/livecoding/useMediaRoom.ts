import {
  type Participant,
  Room,
  RoomEvent,
  Track,
  type AudioTrack,
  type VideoTrack,
  type DisconnectReason,
} from 'livekit-client'
import { onBeforeUnmount, ref, shallowRef } from 'vue'

export interface MediaTile {
  identity: string
  name: string
  isLocal: boolean
  speaking: boolean
  video: VideoTrack | null
  audio: AudioTrack | null
  cameraEnabled: boolean
  microphoneEnabled: boolean
}

/** A room of the media server: the video and the audio of the participants. */
export function useMediaRoom() {
  const tiles = shallowRef<MediaTile[]>([])
  const connected = ref(false)
  let room: Room | null = null

  function toTile(participant: Participant, isLocal: boolean): MediaTile {
    const camera = participant.getTrackPublication(Track.Source.Camera)
    const microphone = participant.getTrackPublication(Track.Source.Microphone)
    return {
      identity: participant.identity,
      name: participant.name || participant.identity,
      isLocal,
      speaking: participant.isSpeaking,
      video: (camera?.track as VideoTrack | undefined) ?? null,
      audio: isLocal ? null : ((microphone?.track as AudioTrack | undefined) ?? null),
      cameraEnabled: participant.isCameraEnabled,
      microphoneEnabled: participant.isMicrophoneEnabled,
    }
  }

  function refresh(): void {
    if (!room) {
      tiles.value = []
      return
    }
    const remote = [...room.remoteParticipants.values()].map((p) => toTile(p, false))
    const local = room.localParticipant.identity ? [toTile(room.localParticipant, true)] : []
    tiles.value = [...local, ...remote]
  }

  /**
   * Connects to the room. With `publish` the camera and the microphone are turned on first:
   * the room is not entered if the user does not allow them.
   */
  async function connect(url: string, token: string, publish: boolean, onDisconnected?: (reason?: DisconnectReason) => void) {
    disconnect()
    room = new Room({ adaptiveStream: true, dynacast: true })
    for (const event of [
      RoomEvent.ParticipantConnected,
      RoomEvent.ParticipantDisconnected,
      RoomEvent.TrackSubscribed,
      RoomEvent.TrackUnsubscribed,
      RoomEvent.TrackMuted,
      RoomEvent.TrackUnmuted,
      RoomEvent.LocalTrackPublished,
      RoomEvent.LocalTrackUnpublished,
      RoomEvent.ActiveSpeakersChanged,
    ]) {
      room.on(event, refresh)
    }
    room.on(RoomEvent.Disconnected, (reason) => {
      connected.value = false
      refresh()
      onDisconnected?.(reason)
    })

    await room.connect(url, token, { autoSubscribe: true })
    connected.value = true
    if (publish) {
      await room.localParticipant.enableCameraAndMicrophone()
    }
    refresh()
  }

  async function setCamera(enabled: boolean) {
    await room?.localParticipant.setCameraEnabled(enabled)
    refresh()
  }

  async function setMicrophone(enabled: boolean) {
    await room?.localParticipant.setMicrophoneEnabled(enabled)
    refresh()
  }

  function disconnect(): void {
    room?.removeAllListeners()
    void room?.disconnect()
    room = null
    connected.value = false
    tiles.value = []
  }

  onBeforeUnmount(disconnect)

  return { tiles, connected, connect, disconnect, setCamera, setMicrophone }
}

/** Asks the browser for the camera and the microphone before entering the room. */
export async function requestDevices(): Promise<void> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true })
  stream.getTracks().forEach((track) => track.stop())
}
