export default class ConcurrencyQueue {
  constructor(queueLength) {
    this.concurrent = queueLength
    this.queue = []
    this.active = []
  }

  /**
   * 
   * @param {Function} task The function that should be executed
   * @param {String} position queue position
   * @returns 
   */
  add = (task, ...args) => {
    return new Promise((resolve, reject) => {
      if (this.active.length < this.concurrent) {
        this.#wrapper(task, args, resolve, reject)
      } else {
        this.queue.push({ task, args, resolve, reject })
      }
    })
  }

  queueSize = this.queue.length

  #wrapper = async (task, args, resolve, reject) => {
    try {
      const result = await task(...args)

      console.log("Should resolve now")

      resolve(result)
    } catch (err) {
      reject(err)
    } finally {
      const { task, args, resolve, reject } = queue.shift()
      if (this.queue.length) this.#wrapper(task, args, resolve, reject)
    }
  }
}
