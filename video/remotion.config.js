import { Config } from '@remotion/cli/config'

// H.264 in an .mp4 -- what every browser and every projector in a defence room
// will play without being asked twice.
Config.setVideoImageFormat('jpeg')
Config.setCodec('h264')
