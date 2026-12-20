export const days = {
  monday: 'Понедельник', tuesday: 'Вторник', wednesday: 'Среда',
  thursday: 'Четверг', friday: 'Пятница', saturday: 'Суббота', sunday: 'Воскресенье'
}
export const meals = { breakfast: 'Завтрак', lunch: 'Обед', dinner: 'Ужин' }

export function address(value) {
  const raw = value.trim()
  let url
  try {
    url = new URL(raw.includes('://') ? raw : 'http://' + raw)
  } catch {}
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username ||
      url.password || url.search || url.hash || url.pathname !== '/') {
    throw Error('Введите адрес сервера без пути, например localhost:8000')
  }
  return url.origin
}

export function dish(day, meal, name, kcal) {
  const dish_name = name.trim()
  const calories = Number(kcal)
  if (!Object.hasOwn(days, day) || !Object.hasOwn(meals, meal)) throw Error('Выберите день и приём пищи')
  if (!dish_name || dish_name.length > 120) throw Error('Укажите название от 1 до 120 символов')
  if (String(kcal).trim() === '' || !Number.isInteger(calories) || calories < 0 || calories > 5000)
    throw Error('Укажите целое число от 0 до 5000')
  return { day, meal, dish_name, calories }
}

export const total = items => items.reduce((sum, item) => sum + item.calories, 0)

export function client(server, send = fetch) {
  const base = address(server) + '/api/menu'
  async function request(path, options) {
    let response
    try {
      response = await send(base + path, { ...options, signal: AbortSignal.timeout(8000) })
    } catch {
      throw Error('Нет связи с сервером. Проверьте адрес, запуск контейнера и доступ к локальной сети.')
    }
    if (!response.ok) throw Error(response.status === 404 ? 'Запись или API не найдены. Обновите меню.' :
      'Ошибка сервера (' + response.status + '). Проверьте данные.')
    if (response.status !== 204) return response.json()
  }
  return {
    async list() {
      const items = await request('')
      if (!Array.isArray(items) || !items.every(i => i && Number.isSafeInteger(i.id) &&
        Object.hasOwn(days, i.day) && Object.hasOwn(meals, i.meal) &&
        typeof i.dish_name === 'string' && Number.isInteger(i.calories)))
        throw Error('Ответ не соответствует формату меню ЛР6')
      return items
    },
    add: item => request('', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item) }),
    remove: id => request('/' + id, { method: 'DELETE' })
  }
}
