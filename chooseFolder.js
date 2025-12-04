import { spawn } from "child_process"
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export const chooseFolder = () => {
  return new Promise((resolve, reject) => {
    const child = spawn("powershell.exe", [ __dirname + "\\chooseFolder.ps1" ])
    let errors = [], dir

    child.stdout.on("data", data => dir = data)

    child.stderr.on("data", data => errors.push(data))

    child.on("exit", () => {
      if (errors.length) return reject(errors) 

      dir = dir.toString('utf8').substring(0, dir.length - 2)
      return resolve(dir)
    })

    child.stdin.end() //end input
  })
}
