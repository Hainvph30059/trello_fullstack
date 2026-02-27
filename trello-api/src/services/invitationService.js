import { StatusCodes } from 'http-status-codes'
import ApiError from '~/utils/ApiError'
import { userModel } from '~/models/userModel'
import { boardModel } from '~/models/boardModel'
import { invitationModel } from '~/models/invitationModel'
import { INVITATION_TYPES, BOARD_INVITATION_STATUS } from '~/utils/constants'
import { pickUser } from '~/utils/formaters'

const createNewBoardInvitation = async (reqBody, inviterId) => {
  try {
    // Người mời: tìm theo request, nên dùng ta tìm theo id từ token
    const inviter = await userModel.findOneById(inviterId)

    // Người được mời: lấy theo email trong body FE
    const invitee = await userModel.findOneByEmail(reqBody.inviteeEmail)

    // Tìm luon cả board ra để lấy data về Id
    const board = await boardModel.findOneById(reqBody.boardId)

    // Nếu không tồn tại 1 trong 3 thì cứ thẳng tay reject
    if (!invitee || !inviter || !board) {
      throw new ApiError(StatusCodes.NOT_FOUND, 'Inviter, Invitee or Board not found!')
    }

    // Tao data cần thiết để lưu vào DB
    // Cố thế thử bỏ hào cấm lưu sai check type, boardInvitation, status để test xem Model validate ok chưa.
    const newInvitationData = {
      inviterId: inviter._id.toString(), // chuyển từ ObjectId về String để sang bên Model có check lại data
      inviteeId: invitee._id.toString(),
      type: INVITATION_TYPES.BOARD_INVITATION,
      boardInvitation: {
        boardId: board._id.toString(),
        status: BOARD_INVITATION_STATUS.PENDING // Default ban đầu trạng thái sẽ là Pending
      }
    }

    // Goi sang Model để lưu vào DB
    const createdInvitation = await invitationModel.createNewBoardInvitation(newInvitationData)
    const getInvitation = await invitationModel.findOneById(createdInvitation.insertedId)

    // Người thứng tin cả board invitation mới tạo thì trả về dữ liệu trên board, inviter, invitee cho FE
    const resInvitation = {
      ...getInvitation,
      board,
      inviter: pickUser(inviter),
      invitee: pickUser(invitee)
    }

    return resInvitation
  } catch (error) {
    throw error
  }
}

const getInvitations = async (userId) => {
  try {
    const getInvitations = await invitationModel.findByUser(userId)

    // Biến đổi biến inviter, invitee, board từ mảng về json Object vì nó chỉ có một phần tử
    const resInvitation = getInvitations.map(i => {
      return {
        ...i,
        inviter: i.inviter[0] || {},
        invitee: i.invitee[0] || {},
        board: i.board[0] || {}
      }
    })
    return resInvitation
  } catch (error) {
    throw error
  }
}

const updateBoardInvitation = async (userId, invitationId, status) => {
  try {
    // Tìm bản ghi invitation trong model
    const getInvitation = await invitationModel.findOneById(invitationId)
    if (!getInvitation) throw new ApiError(StatusCodes.NOT_FOUND, 'Invitation not found!')

    // Sau khi có Invitation rồi thì lấy full thông tin của board
    const boardId = getInvitation.boardInvitation.boardId
    const getBoard = await boardModel.findOneById(boardId)
    if (!getBoard) throw new ApiError(StatusCodes.NOT_FOUND, 'Board not found!')

    // Kiểm tra xem status là ACCEPTED join board mà cái thằng user (invitee) đã là owner hoặc member của board rồi thì trả về thông báo lỗi luon.
    // Note: 2 mảng memberIds va ownerIds cua board no dang la kieu du lieu ObjectId nen cho no ve String het
    // de check
    const boardOwnerAndMemberIds = [...getBoard.ownerIds, ...getBoard.memberIds].toString()
    if (status === BOARD_INVITATION_STATUS.ACCEPTED && boardOwnerAndMemberIds.includes(userId)) {
      throw new ApiError(StatusCodes.NOT_ACCEPTABLE, 'You already a member of this board!')
    }
    // Tạo dữ liệu update
    const updateData = {
      boardInvitation: {
        ...getInvitation.boardInvitation,
        //status: status
        status // để như này luôn nếu cùng tên trường
      }
    }
    // cập nhật status
    const updatedInvitation = await invitationModel.update(invitationId, updateData)
    // thêm user vào memberIds của board
    if (updatedInvitation.boardInvitation.status === BOARD_INVITATION_STATUS.ACCEPTED) {
      await boardModel.pushMemberIds(boardId, userId)
    }
    return updatedInvitation
  } catch (error) {
    throw error
  }
}
export const invitationService = {
  createNewBoardInvitation,
  getInvitations,
  updateBoardInvitation
}