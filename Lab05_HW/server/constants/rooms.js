export const ROOM_IDS = Object.freeze([
  'community-appeal-hub',
  'hen-ho-nhung-khong-yeu',
]);

export function isValidRoom(roomId) {
  return ROOM_IDS.includes(roomId);
}
