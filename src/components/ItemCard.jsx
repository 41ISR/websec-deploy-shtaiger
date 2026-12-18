import { Link } from 'react-router-dom'

const ItemCard = ({ item }) => {
  if (!item) return null
  const imageUrl = item.imageUrl || 'https://via.placeholder.com/600x400?text=No+Image'

  return (
    <Link to={`/item/${item.id}`} className="item-card-link" style={{ textDecoration: 'none', color: 'inherit' }}>
      <div className="item-card">
        <img src={imageUrl} className="item-image" alt={item.title} />
        <div className="item-content">
          <span className="status-badge status-active">Активное</span>
          <h3 className="item-title">{item.title}</h3>
          <p className="item-description">{item.description}</p>
          <div className="item-footer">
            <div>
              <div className="item-price">{item.price} ₽</div>
              <div className="bid-info">
                {item.highestBid ? `${item.highestBid} ₽` : 'Ставок нет'}
                <span className="bid-count">{item.bidCount ?? 0}</span>
              </div>
            </div>
            <div className="item-meta">
              <span className="item-seller">Продавец: {item.username}</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}

export default ItemCard
