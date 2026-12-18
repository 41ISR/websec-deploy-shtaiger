export const getErrorMessage = (err) => {
  return err.response?.data?.error || err.message || 'Неизвестная ошибка'
}
