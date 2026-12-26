import React from 'react'
import Picker from '@emoji-mart/react'
import data from '@emoji-mart/data'

export default function EmojiPicker({ onSelect }) {
  return (
    <Picker
      data={data}
      onEmojiSelect={emoji => onSelect(emoji.native)}
      dynamicWidth
      theme="light"
      navPosition="top"
      previewPosition="none"
      skinTonePosition="search"
      noCountryFlags={false}
      emojiButtonSize={40}
      emojiButtonRadius="10px"
      emojiSize={25}
      maxFrequentRows={2}
      autoFocus={window.matchMedia('(pointer: fine)').matches}
    />
  )
}
