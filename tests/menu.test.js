import test from 'node:test'
import assert from 'node:assert/strict'
import { address, dish, total, client } from '../src/menu.js'

test('Адрес без схемы и HTTPS', () => {
  assert.equal(address(' localhost:8000/ '), 'http://localhost:8000')
  assert.equal(address('https://EXAMPLE.org/'), 'https://example.org')
})
test('Запрет некорректного адреса, пути и пароля', () => {
  for (const value of ['', 'ftp://host', 'user:pass@host', 'host/api', 'host:98765'])
    assert.throws(() => address(value))
})
const item = dish('monday', 'lunch', '  Суп  ', '300')
test('Формат запроса FastAPI', () => {
  assert.deepEqual(item, {day:'monday', meal:'lunch', dish_name:'Суп', calories:300})
})
test('Границы калорийности', () => {
  for (const n of [0, 5000]) assert.equal(dish('sunday','dinner','Салат',n).calories,n)
  for (const n of [-1, 5001, 1.5, '', 'abc']) assert.throws(() => dish('sunday','dinner','Салат',n))
})
test('Проверка названия, дня и приёма пищи', () => {
  for (const name of ['   ', 'я'.repeat(121)]) assert.throws(() => dish('monday','lunch',name,1))
  assert.throws(() => dish('day','lunch','Суп',1))
  assert.throws(() => dish('monday','tea','Чай',1))
})
test('Суммарная калорийность', () => {
  assert.equal(total([]),0)
  assert.equal(total([item,item]),600)
})
test('Загрузка, добавление и удаление с пустым ответом 204', async () => {
  const calls = []
  const api = client('localhost:8000', async (url, options) => {
    calls.push([url,options.method,options.body])
    if (options.method === 'DELETE') return new Response(null,{status:204})
    return Response.json(options.method ? {...item,id:1} : [])
  })
  assert.deepEqual(await api.list(),[])
  assert.equal((await api.add(item)).id,1)
  await api.remove(1)
  const path = 'http://localhost:8000/api/menu'
  assert.deepEqual(calls, [[path,undefined,undefined],[path,'POST',JSON.stringify(item)],[path+'/1','DELETE',undefined]])
})
test('Ошибки сервера, сети и неверная структура данных', async () => {
  const mock = send => client('localhost', send).list()
  await assert.rejects(mock(() => new Response(null,{status:404})),/не найдены/)
  await assert.rejects(mock(() => { throw Error() }),/Нет связи/)
  await assert.rejects(mock(() => Response.json([{}])),/формату/)
})
