import { days, meals, client, address, dish, total } from './menu.js'

const $ = selector => document.querySelector(selector)
const key = 'weekly-menu.server'
const dialog = $('dialog')
let day = Object.keys(days)[(new Date().getDay() + 6) % 7]
let meal, api, items = [], busy = false

function element(type, text) {
  const node = document.createElement(type)
  node.textContent = text
  return node
}

function render() {
  const today = items.filter(i => i.day === day)
  if (api) $('#summary').textContent = 'За неделю  ·  ' + total(items) + ' ккал'
  $('#title').textContent = days[day] + (api ? ' · ' + total(today) + ' ккал' : '')
  $('#refresh').hidden = !api
  $('#days').replaceChildren()
  for (const [id, label] of Object.entries(days)) {
    const button = element('button', label.slice(0, 2))
    button.textContent = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'][Object.keys(days).indexOf(id)]
    button.title = label
    button.setAttribute('aria-pressed', day === id)
    const list = items.filter(i => i.day === id)
    button.append(element('small', list.length ? total(list) + ' ккал' : '—'))
    button.onclick = () => { day = id; render() }
    $('#days').append(button)
  }
  $('#cards').replaceChildren()
  for (const [id, label] of Object.entries(meals)) {
    const card = element('article', '')
    const list = today.filter(i => i.meal === id)
    const heading = element('h3', label)
    heading.prepend(element('b', { breakfast: '☀', lunch: '◒', dinner: '☾' }[id]))
    heading.append(element('small', total(list) + ' ккал'))
    card.append(heading)
    for (const item of list) {
      const row = element('div', '')
      row.className = 'row dish'
      const name = element('div', item.dish_name)
      name.append(element('small', item.calories + ' ккал'))
      const remove = element('button', '×')
      remove.setAttribute('aria-label', 'Удалить ' + item.dish_name)
      remove.onclick = () => {
        if (confirm('Удалить «' + item.dish_name + '»?')) run(async () => {
          await api.remove(item.id)
          items = items.filter(i => i.id !== item.id)
        })
      }
      row.append(name, remove)
      card.append(row)
    }
    if (!list.length) card.append(element('p', api ? 'Пока нет блюд' : 'Подключите сервер'))
    const add = element('button', '+ Добавить блюдо')
    add.disabled = !api
    add.onclick = () => {
      meal = id
      $('#editor').reset()
      $('#issue').textContent = ''
      $('#when').textContent = days[day] + ' · ' + label
      dialog.showModal()
      $('#name').focus()
    }
    card.append(add)
    $('#cards').append(card)
  }
}

async function run(action) {
  if (busy) return
  busy = true
  $('#issue').textContent = $('#error').textContent = ''
  document.body.inert = true
  dialog.inert = true
  document.body.classList.add('busy')
  try {
    await action()
  } catch (err) {
    $(dialog.open ? '#issue' : '#error').textContent = err.message
  } finally {
    document.body.inert = dialog.inert = busy = false
    document.body.classList.remove('busy')
    render()
  }
}

function connect() {
  return run(async () => {
    const url = address($('#server').value)
    const next = client(url)
    const data = await next.list()
    localStorage.setItem(key, url)
    api = next
    items = data
    $('#status').textContent = '● ' + new URL(url).host
    $('#connect').hidden = true
  })
}
$('#connect').onsubmit = e => { e.preventDefault(); connect() }
$('#status').onclick = () => {
  $('#connect').hidden = api && !$('#connect').hidden
  if (!$('#connect').hidden) $('#server').select()
}
$('#refresh').onclick = () => run(async () => { items = await api.list() })
$('#cancel').onclick = () => dialog.close()
dialog.oncancel = e => { if (busy) e.preventDefault() }
$('#editor').onsubmit = e => {
  e.preventDefault()
  run(async () => {
    const data = dish(day, meal, $('#name').value, $('#kcal').value)
    items.push(await api.add(data))
    dialog.close()
  })
}
render()
const saved = localStorage.getItem(key)
if (saved) {
  $('#server').value = saved
  connect()
}
