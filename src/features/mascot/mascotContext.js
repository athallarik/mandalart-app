import { createContext, useContext } from 'react'

export const MascotContext = createContext({
  mode: 'off', setMode: () => {}, moment: null, strength: () => 0,
  celebrate: () => {}, say: () => {}, touch: () => {}, stage: null,
})

/**
 * - celebrate(kind, vars): something was achieved
 * - say(text, who): answer a tap on a character ('tun' unless told otherwise)
 * - touch(element): something on the page was tapped; the characters glance at it
 * - moment: what is being said right now and by whom, or null. One speaker at a time.
 * - stage: moves the characters (characters/stage.js)
 */
export const useMascot = () => useContext(MascotContext)
