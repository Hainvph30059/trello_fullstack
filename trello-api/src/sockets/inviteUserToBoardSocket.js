export const inviteUserToBoardSocket = (socket) => {
  // lắng nghe sự kiện client emit lên có tên FE_USER_INVITED_TO_BOARD
  socket.on('FE_USER_INVITED_TO_BOARD', (invitation) => {
    // cách làm nhanh và đơn giản : Emit ngược lại một sự kiện về cho mọi client khác ( ngoại trừ chính cái client gửi request lên), để phía
    // FE check
    socket.broadcast.emit('BE_USER_INVITED_TO_BOARD', invitation)
  })
}