import { chooseFolder } from"./chooseFolder.js"
import fs from "node:fs/promises"
import path from"path"
import { parseFile } from "music-metadata"
import WaveFile from '@chatopera/wavefile'
import { FileDecoder, FileEncoder } from 'flac-bindings'

// const TRANSCODING_MAX = 5
// const SEARCHING_MAX = 20

let transcoded = []

// const transcodeQueue = new Queue(TRANSCODING_MAX)
// const searchQueue = new Queue(SEARCHING_MAX)

const scanFiles = async () => {
  try {
    const dir = await chooseFolder()

    let contents = await fs.readdir(dir, { withFileTypes: true })

    contents.forEach(v => {
      readContents(v, dir)
    })
  } catch (err) {
    if (Array.isArray(err)) console.error(err.join("\n"))
    console.error(err)
  }
}

/**
 *
 * @param {import("node:fs").Dirent} file File result
 * @param {string} parent
 */
const readContents = async (file, parent) => {
  if (file.isFile()) return scanFile(file.name, parent)

  const absolutePath = path.join(parent, file.name)

  const contents = await fs.readdir(absolutePath, { withFileTypes: true })

  contents.forEach(v => {
    // searchQueue.add(
      readContents(v, absolutePath)
    // )
    // .then(() => {
    //   console.log("RECEIVED RESOLVE")
    // })
  })
}

/**
 * Read the file metadata and downsample if required
 * @param {string} file The file name
 * @param {string} parent The directory containing the file
 * @returns
 */
const scanFile = async (file, parent) => {
  const type = path.extname(file).substring(1).toLocaleLowerCase()
  if (
    type !== "wav"
    && type !== "flac"
  ) return

  const absolutePath = path.join(parent, file)

  const metadata = await parseFile(absolutePath)
  const { bitsPerSample = 0, sampleRate = 0 } = metadata.format

  if (sampleRate > 48000) console.log("high sample rate", absolutePath)
  if (bitsPerSample > 24) console.log("high bit depth", absolutePath)

  if (
    sampleRate > 48000
    || bitsPerSample > 24
  ) {
    if (type === "wav") transcodeWav(absolutePath, metadata.format)
    if (type === "flac") transcodeFlac(absolutePath, metadata.format)

    transcoded.push(absolutePath)
  }
}

/**
 * Downsample a wav file
 * @param {string} absolutePath The full file path
 * @param {import("music-metadata").IFormat} format The music format
 */
const transcodeWav = async (absolutePath, format) => {
  try {
    const file = await fs.readFile(absolutePath)
    const { bitsPerSample = 0, sampleRate = 0 } = format

    let wav = new WaveFile(file)

    if (bitsPerSample > 24) wav.toBitDepth("24")
    if (sampleRate > 48000) wav.toSampleRate(48000)

    await fs.rename(absolutePath, absolutePath + ".bak")
    await fs.writeFile(absolutePath, wav.toBuffer())
  } catch (err) {
    console.error(err)
  }
}

/**
 * Downsample a wav file
 * untested!
 * @param {string} absolutePath The full file path
 * @param {import("music-metadata").IFormat} format The music format
 */
const transcodeFlac = async (absolutePath, format) => {
  try {
    const { bitsPerSample = 0, sampleRate = 0 } = format
    const newPath = absolutePath + ".bak"

    const flacDecoder = new FileDecoder({ file: newPath })
    .pipe(new FileEncoder({
      file: absolutePath,
      bitDepth: bitsPerSample > 24 ? 24 : undefined,
      sampleRate: sampleRate > 48000 ? 48000 : undefined
    }))

    await fs.rename(absolutePath, newPath)
    await fs.writeFile(absolutePath, flacDecoder)
  } catch (err) {
    console.error(err)
  }
}

// const addToTranscodedList = absolutePath => {

// }

scanFiles()

// scanFile("Dopbwoy & Jonna Fraser - Erop Eraf Moombahton Edit # BUTR.wav", "M:/mix/bootlegs")
