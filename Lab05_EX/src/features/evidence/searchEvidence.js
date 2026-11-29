export function searchEvidence(clips, input) {
  if (
    !input ||
    typeof input !== 'object' ||
    Array.isArray(input) ||
    Object.keys(input).length !== 1 ||
    !Object.hasOwn(input, 'player') ||
    typeof input.player !== 'string'
  ) {
    throw new Error('Provide only a player string.')
  }

  const player = input.player.trim()

  if (!player || player.length > 80) {
    throw new Error('Player must contain between 1 and 80 characters.')
  }

  const query = player.toLowerCase()

  const matches = clips
    .filter((clip) => clip.player.toLowerCase().includes(query))
    .map((clip) => ({
      _id: clip._id,
      title: clip.title,
      player: clip.player,
      type: clip.type,
      description: clip.description,
    }))

  return {
    player,
    total: matches.length,
    clips: matches,
  }
}
