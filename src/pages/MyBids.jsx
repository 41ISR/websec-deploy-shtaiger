import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/api'
import { getErrorMessage } from '../utils/getErrorMessage'

const MyBids = () => {
  const [bids, setBids] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api.getMyBids()
        setBids(data)
      } catch (err) {
        setError(getErrorMessage(err))
      }
    }
    load()
  }, [])

  const winningCount = bids.filter((bid) => bid.isWinning).length
  const totalAmount = bids.reduce((sum, bid) => sum + Number(bid.amount || 0), 0)

  return (
    <div className="container">
      <div className="page-header">
        <h1>Мои ставки</h1>
        <p className="page-subtitle">История ваших ставок на товары</p>
      </div>

      {error && <div className="alert alert-error active">{error}</div>}

      <div className="bids-summary">
        <div className="summary-card">
          <span className="summary-value">{bids.length}</span>
          <span className="summary-label">Всего ставок</span>
        </div>
        <div className="summary-card winning">
          <span className="summary-value">{winningCount}</span>
          <span className="summary-label">Лидирующих ставок</span>
        </div>
        <div className="summary-card">
          <span className="summary-value">{totalAmount} ₽</span>
          <span className="summary-label">Общая сумма</span>
        </div>
      </div>

      <div className="bids-list">
        {bids.length === 0 ? (
          <div className="empty-state">У вас пока нет ставок</div>
        ) : (
          bids.map((bid) => (
            <div key={bid.id} className={`bid-item ${bid.isWinning ? 'winning' : ''}`}>
              <div className="bid-item-content">
                <div className="bid-item-header">
                  <Link to={`/item/${bid.itemId}`} className="bid-item-title">
                    {bid.itemTitle}
                  </Link>
                  {bid.isWinning ? (
                    <span className="winning-badge">🏆 Лидирую</span>
                  ) : (
                    <span className="outbid-badge">Перебита</span>
                  )}
                </div>
                <div className="bid-item-meta">
                  <span>⏰ {bid.createdAt ? new Date(bid.createdAt).toLocaleString('ru-RU') : ''}</span>
                </div>
              </div>
              <div className="bid-item-amount">
                <span className="bid-amount">{bid.amount} ₽</span>
                <span className="bid-status">Моя ставка</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default MyBids
