import Joi from 'joi'
import { StatusCodes } from 'http-status-codes'
import ApiError from '~/utils/ApiError'
import { OBJECT_ID_RULE, OBJECT_ID_RULE_MESSAGE } from '~/utils/validators'

const createNew = async (req, res, next) => {
  const correctCondition = Joi.object({
    boardId: Joi.string().required().pattern(OBJECT_ID_RULE).message(OBJECT_ID_RULE_MESSAGE),
    columnId: Joi.string().required().pattern(OBJECT_ID_RULE).message(OBJECT_ID_RULE_MESSAGE),
    title: Joi.string().required().min(3).max(50).trim().strict()
  })

  try {
    // {abortEarly: false} trả về tất cả các lỗi nếu có
    await correctCondition.validateAsync(req.body, { abortEarly: false })
    // validate dữ liệu thành công thì tiếp tục xử lý
    next()
  } catch (error) {
    next(new ApiError(StatusCodes.UNPROCESSABLE_ENTITY, new Error(error).message)) // Gọi next để chuyển lỗi cho middleware xử lý lỗi
  }
}

const update = async (req, res, next) => {
  // Lưu ý kiểm tra điều kiện trong trường hợp Update
  const correctCondition = Joi.object({
    title: Joi.string().min(3).max(50).trim().strict(),
    description: Joi.string().optional()
  })

  try {
    // Chỉ định abortEarly: false để trong trường hợp có nhiều lỗi validation thì trả về tất cả lỗi (video 52)
    // Bỏ vòng trong trường hợp update, cho phép Unknown để kiểm tra các ngày mẫu số field lên
    await correctCondition.validateAsync(req.body, {
      abortEarly: false,
      allowUnknown: true
    })
    next()
  } catch (error) {
    next(new ApiError(StatusCodes.UNPROCESSABLE_ENTITY, new Error(error.message)))
  }
}

export const cardValidation = {
  createNew,
  update
}