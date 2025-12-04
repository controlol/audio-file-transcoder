import { chooseFolder } from"./chooseFolder.js"
import fsPromise from "fs/promises"
import fs from'fs'
import path from"path"
import { parseFile } from "music-metadata"
import WaveFile from '@chatopera/wavefile'
import { FileDecoder, FileEncoder } from 'flac-bindings'

const TRANSCODING_MAX = 5
const SEARCHING_MAX = 20

let transcoded = []

// const transcodeQueue = new Queue(TRANSCODING_MAX)
// const searchQueue = new Queue(SEARCHING_MAX)

const scanFiles = async () => {
  try {
    const dir = await chooseFolder()

    let contents = await fsPromise.readdir(dir, { withFileTypes: true })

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
 * @param {fs.Dirent} file File result
 */
const readContents = async (file, parent) => {
  if (file.isFile()) return scanFile(file.name, parent)

  const absolutePath = path.join(parent, file.name)

  const contents = await fsPromise.readdir(absolutePath, { withFileTypes: true })

  contents.forEach(v => {
    // searchQueue.add(
      readContents(v, absolutePath)
    // )
    // .then(() => {
    //   console.log("RECEIVED RESOLVE")
    // })
  })
}

const scanFile = async (file, parent) => {
  const type = path.extname(file).substring(1).toLocaleLowerCase()
  if (
    type !== "wav"
    && type !== "flac"
  ) return

  const absolutePath = path.join(parent, file)

  const metadata = await parseFile(absolutePath)

  if (metadata.format.sampleRate > 48000) console.log("high sample rate", absolutePath)
  if (metadata.format.bitsPerSample > 24) console.log("high bit depth", absolutePath)

  if (
    metadata.format.sampleRate > 48000
    || metadata.format.bitsPerSample > 24
  ) {
    if (type === "wav") transcodeWav(absolutePath, metadata.format)
    if (type === "flac") transcodeFlac(absolutePath, metadata.format)

    transcoded.push(absolutePath)
  }
}

const transcodeWav = async (absolutePath, format) => {
  try {
    const file = await fsPromise.readFile(absolutePath)
    const { bitsPerSample, sampleRate } = format

    let wav = new WaveFile(file)

    if (bitsPerSample > 24) wav.toBitDepth("24")
    if (sampleRate > 48000) wav.toSampleRate(48000)

    await fsPromise.rename(absolutePath, absolutePath + ".bak")
    await fsPromise.writeFile(absolutePath, wav.toBuffer())
  } catch (err) {
    console.error(err)
  }
}

// untested
const transcodeFlac = async (absolutePath, format) => {
  try {
    const { bitsPerSample, sampleRate } = format
    const newPath = absolutePath + ".bak"
    await fsPromise.rename(newPath)

    new FileDecoder({ file: newPath })
    .pipe(new FileEncoder({
      file: absolutePath,
      bitDepth: bitsPerSample > 24 ? 24 : undefined,
      sampleRate: sampleRate > 48000 ? 48000 : undefined
    }))

    await fsPromise.rename(absolutePath + ".bak")
  } catch (err) {
    console.error(err)
  }
}

const addToTranscodedList = absolutePath => {

}

scanFiles()

// scanFile("Dopbwoy & Jonna Fraser - Erop Eraf Moombahton Edit # BUTR.wav", "M:/mix/bootlegs")
