import { create } from 'zustand'
import { api } from '../api/api'

export const useItemStore = create((set) => ({
  items: [],
  getItems: async () => {
    try {
      const data = await api.getItems()
      set({ items: data })
    } catch (err) {
      console.error(err)
    }
  },
}))
