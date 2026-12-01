# Контрольная точка — 1 декабря 2026 (latest CI: modal + responsive + board persistence)

- PR #180 остаётся OPEN, ветка `test/modal-keyboard-focus-audit`; HEAD `d8147bd0dc04c0acb92a7a012327f61a287e394a`. `main` не изменялся. PR на 181 коммит впереди и 0 позади; GitHub сообщает mergeable=true, но release gate ещё не закрыт.
- На одном и том же HEAD `d8147bd0`:
  - Quality Checks: PASS — 623/623 теста, 0 failures.
  - Quality Gate build-and-tests: PASS.
  - Thomas Promise Acceptance: PASS.
  - Responsive Audit: PASS; responsive screenshots upload завершён.
  - Modal UX Audit: PASS — длинные диалоги/закрытие, keyboard focus containment/restoration, rapid queue FIFO/no-loss/focus restoration, required-dismissal policy.
  - Quality Gate browser-persistence: board save/reload audit PASS; отдельный следующий шаг Visual Smoke ещё выполняется.
  - Visual Smoke screenshot workflow: capture interactive screens ещё выполняется; итог и артефакты пока не подтверждены.
- Важное исправление теста modal dismissal: Bootstrap modal fade transition ожидался не полностью. Добавлено ожидание `bootstrap.Modal.getInstance(...)._isTransitioning === false` перед assertions; строгая проверка protected Escape/backdrop и обычного Escape сохранена. Commit `d8147bd0`.
- На последнем опросе оставались активны только browser-persistence Visual Smoke и Visual Smoke screenshots. Не считать их PASS, пока GitHub Actions не завершит jobs.
- Не сливать PR до завершения обоих visual smoke путей и проверки артефактов. После полного CI — перейти к сквозной ручной приёмке case-001 и case-002: ветки, все концовки, save/load, replay и межделовые последствия. Новые расследования оставить после 1.0.

---

# Контрольная точка — 1 декабря 2026 (CI failure triage + browser harness isolation)

- PR #180 остаётся открыт; `main` не изменялся.
- CI для head `6ef0bab10e58804c1c8b44def613e9d7f5433b76` завершился:
  - Thomas Promise Acceptance: PASS.
  - Responsive Audit: PASS.
  - Quality Checks: FAIL; 620/622 тестов прошли, два падения только в новых ending assertions.
  - Quality Gate build-and-tests: те же 2 тестовых падения.
  - Modal UX: long dialogs и keyboard focus PASS; rapid queue FAIL на финальном восстановлении фокуса.
  - Quality Gate browser-persistence: FAIL; tutorial/queued narrative backdrop перекрыл вкладку доски.
  - Visual Smoke: FAIL; отложенный first-run tutorial открылся поверх partial ending report.
- Точные причины и исправления:
  1. `tests/alternate-endings.test.mjs`: case-002 реальная концовка выдаёт два социальных последствия при broken promise + low trust, тест ожидал 1. Обновлено ожидание на 2. Искусственный case-001 fixture содержал фразу без слов о нарушенном обещании, из-за чего текстовая проверка была некорректной; fixture теперь явно сообщает о нарушенном обещании.
  2. `scripts/modal-queue-audit.mjs`: тест изолирует modal queue от отложенного 3-секундного first-run tutorial, выставляя `detective_archive_tutorial_completed=true` до загрузки приложения. Проверки FIFO, очереди и focus restoration сохранены.
  3. `scripts/board-persistence-audit.mjs`: тот же тестовый контекст пропускает onboarding, а новый helper дожидается полного завершения двух независимых case-start / location-intro сообщений перед кликом по вкладке; тот же drain выполняется после reload. Проверки сохранения доски не ослаблены.
  4. `scripts/visual-smoke.mjs`: только изолированный partial-ending context помечает tutorial завершённым до загрузки; это предотвращает конкурирующий onboarding modal, не затрагивая основной первый запуск и скриншоты обучения.
- Production/gameplay-код не менялся. Изменения — исправление двух некорректных тестовых ожиданий и изоляция браузерных acceptance harness от независимого onboarding flow.
- Коммиты исправлений:
  - `2ceb2b55` ending assertions;
  - `f76289e7` modal queue isolation;
  - `4b6c2040` board persistence modal queue drain;
  - `ffc688e8` partial visual smoke isolation.
- Эти исправления ещё не прошли повторный CI; новый результат не считать PASS.
- Следующие действия:
  1. Дождаться CI на актуальном HEAD.
  2. Проверить 622+ тестов и browser-persistence / modal / visual smoke.
  3. Если Modal Queue всё ещё FAIL без tutorial, исследовать focus lifecycle отдельно, не ослабляя assertion.
  4. После зелёного CI перейти к сквозной ручной приёмке case-001 и case-002: ветки, концовки, save/load, replay, межделовые последствия.
  5. PR #180 не сливать до release gate; новые расследования оставить после 1.0.

---

# Контрольная точка — 30 ноября 2026 (authored ending matrix for both cases)

- PR #180 открыт, ветка `test/modal-keyboard-focus-audit`, `main` не изменялся.
- CI на предыдущем HEAD `c5697e86b52d70aba8059139e39ceed2c04ebc8d`: шесть workflow / семь jobs все QUEUED. Не считать тесты пройденными.
- Дополнительно изучены реальные `assets/data/cases/case-001/endings.js`, `case-002/endings.js` и `AlternateEndings.determineEnding`.
- Добавлен helper `loadAuthoredEndings` в `tests/alternate-endings.test.mjs`, который загружает реальные файлы концовок через проектный `registerData('ending', ...)` контракт, а не использует выдуманные fixtures.
- Добавлены два теста реальной матрицы концовок:
  - case-001: идеальная при `mary_full_confession` + `blackwood_location_revealed`; частичная при 6 уликах; провал при 5.
  - case-002: идеальная при `full_confession_kane`; частичная при 4 уликах; провал при 3.
- Изменение тестовое; production-код не менялся. Commit `8f2793a5824ceb99b6f359b556bb53a17022f1a7`. Все тесты написаны, но ещё не подтверждены CI.
- На `package.json`: `npm test` использует `node --test`, `npm run build` запускает syntax check, game-data validation и весь набор тестов.
- Ранее добавленные тесты: 4 replay/history/idempotency tests и 6 ending/social tests до этого дополнения. Теперь в ending suite добавлено ещё 2 теста.
- PR не сливать до зелёного CI и ручной приёмки обоих дел.

### Следующие действия
1. Получить актуальный HEAD PR и workflow runs для последнего коммита.
2. Проверить, что Quality Checks и Quality Gate исполняют весь Node test suite, включая новые тесты.
3. Разобрать точные логи любых FAIL; не ослаблять проверки.
4. Получить Modal UX, Visual Smoke, Responsive Audit и Thomas Promise на одном SHA.
5. После зелёного CI — сквозная ручная приёмка case-001 и case-002: все концовки, save/load, replay и история.
6. Подготовить release checklist 1.0; новые дела после релиза.

---

# Контрольная точка — 30 ноября 2026 (authored case-002 ending regression)

- PR #180 остаётся открыт, ветка `test/modal-keyboard-focus-audit`, head до последнего изменения был `f8ee4039039ae1ae51b69a4a896a3c8c7c679699`. `main` не изменялся.
- На `f8ee403` все шесть workflow зарегистрированы, но все семь jobs (Quality Checks; Quality Gate build-and-tests/browser-persistence; Responsive; Thomas Promise; Modal UX; Visual Smoke) находятся в QUEUED. Это не даёт результатов PASS/FAIL; CI runner не приступил к выполнению.
- Проверены `package.json`: `npm test` использует `node --test`, `npm run build` выполняет syntax check, game-data validation и весь набор тестов. Новые файлы `tests/progress-tracker-replay.test.mjs` и `tests/alternate-endings.test.mjs` автоматически подхватываются Node test runner.
- При повторном просмотре обнаружено, что существующий social consequence тест в `alternate-endings.test.mjs` использовал искусственный fixture для case-001, хотя реальные social consequence правила прописаны в authored case-002 endings. Добавлен отдельный интеграционный тест, который загружает `assets/data/cases/case-002/endings.js` через реальный `registerData('ending', ...)` контракт и проверяет, что broken promise Томаса появляется в идеальной концовке второго дела.
- Изменение добавлено в `tests/alternate-endings.test.mjs`, commit `72b996203e3f603e32e78b7edccafb5dda9d882f`. Это тестовое покрытие, production-код не менялся. Тест ещё не запускался CI и не считается прошедшим.
- Никаких результатов предыдущих SHA не переносить на новый HEAD. PR не сливать до зелёного CI и ручной приёмки.

### Следующие действия
1. Получить актуальный HEAD PR и workflow runs после commit `72b9962`.
2. Дождаться Quality Checks / Quality Gate и проверить все новые тесты.
3. Получить Modal UX, Visual Smoke, Responsive Audit и Thomas Promise на одном SHA.
4. После зелёного CI перейти к сквозной ручной приёмке case-001 и case-002: все концовки, save/load, replay и история.
5. Подготовить release checklist 1.0; не расширять объём игры новыми делами до релиза.

---

# Контрольная точка — 30 ноября 2026 (Replay + ending selection regression coverage)

- PR #180 открыт; ветка `test/modal-keyboard-focus-audit`, `main` не менялся.
- Предыдущий проверенный CI head `ab3e02d1b32a3cfe281b86bd02f5e25c9dc2b1d0` имел шесть workflow в QUEUED; не переносить результаты на последующие коммиты.
- Добавлен `tests/progress-tracker-replay.test.mjs`: четыре теста для раздельных runId, разных концовок в истории, идемпотентной фиксации одного run, сохранения активного прохождения/истории через toJSON/fromJSON, а также failed и solved записей.
- Добавлен `tests/alternate-endings.test.mjs`: пять тестов для обязательных insight идеальной концовки, выбора наивысшего частичного evidence threshold, solved fallback вместо failure, явного failed override, и последствий нарушенного обещания в идеальной концовке.
- Эти тесты добавлены, но пока не исполнялись в CI; статус — написаны, ожидают автоматического подтверждения. Production-код не менялся.
- Последние коммиты: `91f88c6c` (replay tests), `ab3e02d1` (realm-safe assertions), `65c5878a` (ending selection tests), `9f03296c` (social consequence fixture).
- Не менять production без воспроизводимого дефекта. Не сливать PR до успешного CI и ручной приёмки двух расследований.

### Следующие действия
1. Получить актуальный HEAD PR и workflow runs; проверить Quality Checks / Quality Gate.
2. Убедиться, что новые тесты выполняются и проходят; если FAIL — разбирать точный лог, не ослаблять утверждения.
3. Проверить Modal UX, Visual Smoke, Responsive Audit и Thomas Promise на одном SHA.
4. После полного CI перейти к сквозной ручной приёмке case-001 и case-002: ветки, все концовки, save/load, replay, история.
5. Подготовить финальный release checklist 1.0.

---

# Контрольная точка — 30 ноября 2026 (Modal Queue audit: устранена гонка fade transition в тесте)

- Актуальный PR #180 / предыдущий tested head `c82292e10f9ce995c8c495a8e1e4bc53d7932a06`; PR открыт, `main` не менялся.
- На этом SHA Modal UX: long dialogs/close PASS; keyboard focus containment/restoration PASS; rapid narrative queue FAIL; required-dismissal policy пропущена вследствие предыдущего fail.
- Точный лог queue audit: ожидаемая opener-кнопка существует и подключена; модальное окно уже скрыто; очередь равна 0; фактический activeElement — BODY; `modalIsShowing=true`. В коде EventController следующий queued modal запускается синхронно из `hidden.bs.modal`. Аудит ожидал только появления CSS-класса `.show`, который Bootstrap выставляет в начале fade-in, и мог нажать кнопку закрытия до окончания transition.
- Подтверждённое исправление только теста: `scripts/modal-queue-audit.mjs` теперь после появления следующего queued dialog ждёт также `bootstrap.Modal.getInstance(root)._isTransitioning === false` перед взаимодействием. FIFO, количество сообщений, очистка очереди и строгая проверка возврата фокуса сохранены. Production-код не менялся.
- Code commit: `8f82f52339b371f719888e170f12c8a636e22d8a`. Исправление ещё не подтверждено CI.
- Другие workflow на предыдущем SHA оставались queued; Thomas Promise ранее имел PASS на предыдущем тестовом SHA. Не переносить результаты на новый head без повторного запуска.
- PR #180 не сливать; `main` не изменялся.

### Следующие действия
1. Дождаться CI для `8f82f52339b371f719888e170f12c8a636e22d8a`.
2. Проверить, проходит ли rapid queue на всех трёх viewport и запускается ли required-dismissal policy.
3. Получить Quality Checks, Quality Gate, Visual Smoke, Responsive Audit и Thomas Promise на одном head.
4. После полного PASS перейти к ручной приёмке case-001 и case-002: ветки, концовки, save/load, replay и история.
5. Не начинать новые расследования до релиза 1.0.

---

# Контрольная точка — 30 ноября 2026 (Thomas Promise PASS; Modal UX focus PASS)

- Актуальный PR #180 открыт, head `50642b4091d3d394c54f7f7f1a6b118b6e304447`, base `main`. `main` не изменялся, PR не сливать до полного release gate.
- Thomas Promise Acceptance завершился SUCCESS. Browser log подтверждает оба сценария: `pending -> fulfilled` и `pending -> broken`; оба исхода сохраняются после reload и влияют на следующий разговор Томаса. Скриншоты теста загружены как artifact (ID `15387807102`).
- Modal UX Audit: `Audit long dialogs and close behavior` PASS; `Audit keyboard focus containment and restoration` PASS. Сейчас выполняется `Audit rapid narrative queue delivery`; проверка обязательных narrative modal dismissal ещё pending.
- Остальные workflow на том же SHA пока queued: Quality Checks, Visual Smoke, Responsive Audit, Quality Gate (build-and-tests + browser-persistence). Не считать их пройденными.
- Повторно просмотрен `scripts/modal-queue-audit.mjs`: тест создаёт реальную opener-кнопку, отправляет 10 modal events, проверяет 9 queued entries, FIFO, отсутствие потерь, очистку очереди и возврат фокуса на трёх viewport (320×720, 390×844, 1440×900). Проверки не ослаблялись.
- Новые изменения production-кода не требуются на основании текущих данных. Не менять production без конкретного воспроизводимого дефекта.
- PR #180 остаётся открытым; merge gate не закрыт, так как полный CI на одном SHA ещё не завершён и ручная приёмка обоих дел не проведена.

### Следующие действия
1. Дождаться завершения Modal UX: rapid queue FIFO и required dismissal policy.
2. Получить результаты Quality Checks, Quality Gate, Visual Smoke и Responsive Audit на этом же SHA.
3. Исправлять только ошибки, подтверждённые свежими логами.
4. После полного CI перейти к ручной приёмке case-001 и case-002: сюжетные ветки, концовки, save/load, replay и история.
5. Подготовить release checklist 1.0. Новые расследования и NG+ отложены до релиза.

---

# Контрольная точка — 30 ноября 2026 (Visual Smoke diagnostics + mobile modal viewport tolerance)

- На head `7fca627864ee872d347f3f389d6766a66d34d960` Quality Checks завершился PASS: 610/610 тестов, 0 failures.
- Visual Smoke завершился FAIL на ожидании `#universal-modal.show .ending-report--partial`; 10 скриншотов успешно созданы и загружены. Точный лог подтверждает, что концовка/состояние дела дошли до финального ожидания, но отчёт не стал видимым за 10 секунд. В `scripts/visual-smoke.mjs` добавлено диагностическое сообщение с trace событий, состоянием modal DOM, очереди и case state при timeout. Это не меняет тайм-аут и не ослабляет проверку.
- Modal UX: длинные диалоги прошли. Keyboard audit упал только из-за header.top = -1.035 CSS px при viewport width 390; остальные элементы находились в границах, close button видима и доступна, горизонтального overflow не было. Это subpixel rounding вертикально центрированного Bootstrap modal, а не фактическое обрезание интерфейса. В `scripts/modal-keyboard-audit.mjs` допущен только 2 CSS px tolerance для header edge; close button clipping checks остались прежними. Остальные modal checks были пропущены после fail.
- Подтверждённые изменения:
  - `scripts/visual-smoke.mjs`: richer failure diagnostics for partial ending modal.
  - `scripts/modal-keyboard-audit.mjs`: 2px subpixel edge tolerance for centered modal header; функциональные проверки сохранены.
- Последний code commit: `c608d6220ea14a38b6406467b8e1b9e1fbf7b733`.
- PR #180 остаётся открытым. До получения нового CI эти изменения не считаются прошедшими. Не сливать PR в `main`.

### Следующие действия
1. Дождаться CI для актуального head `c608d6220ea14a38b6406467b8e1b9e1fbf7b733`.
2. Проверить, проходит ли Modal UX keyboard audit, затем rapid queue и required-dismissal policy.
3. Использовать расширенную ошибку Visual Smoke, чтобы отличить неправильный ending event от проблемы очереди/отображения отчёта.
4. После полного PASS всех обязательных workflow перейти к ручной приёмке case-001 и case-002: ветки, концовки, save/load, replay и история.
5. Новые расследования отложены до релиза 1.0.

---

# Контрольная точка — 30 ноября 2026 (актуальное состояние PR #180)

- Проверено непосредственно через GitHub: PR #180 открыт, head `c746caaf287106c56d89aefe026c5a4a3f2f56a6`, base `main`, mergeable=true; ветка опережает `main` на 147 коммитов и не отстаёт от неё. `main` не изменялся.
- Для текущего head созданы шесть workflow: Quality Checks, Quality Gate (включает build-and-tests и browser-persistence), Responsive Audit, Thomas Promise Acceptance, Visual Smoke и Modal UX Audit. Все шесть run и все их jobs находятся в состоянии `queued`; ни один не завершился. Следовательно, текущего подтверждения PASS/FAIL нет, а прежние результаты относятся только к прежним SHA.
- Commit status API для текущего SHA не содержит опубликованных status checks. Не трактовать это как успешное прохождение.
- В актуальных диагностических скриптах:
  - Visual Smoke собирает trace `case:solved`, `ending:determined`, `modal:show` и требует `case-001-partial` плюс отображённый `.ending-report--partial`.
  - Modal Queue Audit фиксирует ожидаемую цель фокуса, её connected-состояние, фактический activeElement, видимость модального окна и состояние очереди.
- Статический аудит исходников подтверждает, что `EventController` сохраняет первый opener на весь пакет модальных окон, показывает queued окна FIFO и возвращает фокус после последнего `hidden.bs.modal`. Это ещё не заменяет браузерную проверку; не менять production-код без воспроизводимого CI-лога.
- Проверены условия концовки case-001: `case-001-partial` выбирается при `evidence_count_6`, если не выполнены условия perfect ending. Диагностический маршрут должен доказать, что тестовый сохранённый прогресс удовлетворяет именно этим предусловиям.
- Merge запрещён, несмотря на `mergeable=true`: требуется завершённый CI на одном актуальном SHA и ручная приёмка двух расследований.

### Следующие действия

1. Получить завершённые результаты шести workflow для текущего head; пока все jobs queued, не объявлять CI пройденным и не создавать пустые коммиты ради искусственного запуска.
2. Если очередь GitHub Actions не двигается, проверить доступность/настройки runners в GitHub Actions перед следующими изменениями.
3. По логам Modal UX и Visual Smoke локализовать конкретный дефект; менять production только при подтверждении.
4. После полного PASS выполнить ручную приёмку case-001 и case-002: ветки, концовки, сохранение, загрузка, replay и история.
5. Подготовить release checklist 1.0. Новые расследования отложены до релиза.

---

# Контрольная точка — 30 ноября 2026 (Visual Smoke и Modal Queue: диагностический проход)

- На PR #180 / head `0bd8d089b29debd57247a2e9c38d8ea3e476b911` предыдущие подтверждённые результаты сохраняются: Quality Checks и Quality Gate PASS (610/610 на предыдущем SHA), Responsive Audit PASS на 8 разрешениях, Thomas Promise Acceptance PASS.
- Modal UX: длинные диалоги и keyboard focus containment/restoration прошли; очередь из 10 быстрых сюжетных сообщений завершилась ошибкой на финальном восстановлении фокуса (timeout в прежней проверке).
- Visual Smoke: 10 скриншотов созданы и загружены как artifact, но тест завершился timeout на проверке частичной концовки дела №1.
- Production-код не менялся в ответ на эти две ошибки. Исправления сделаны в диагностических тестах:
  1. `scripts/visual-smoke.mjs`: добавлен trace событий `case:solved`, `ending:determined`, `modal:show`; проверка отдельно подтверждает выбор `case-001-partial` и затем отображение итогового протокола. Это поможет отличить неверный выбор концовки от проблемы отображения/очереди.
  2. `scripts/modal-queue-audit.mjs`: вместо непрозрачного ожидания focus добавлена диагностика ожидаемой цели фокуса, её connected-состояния, фактического activeElement и состояния очереди/Bootstrap modal.
- Диагностический head: `7758ab6cb0ddb4012c6d28b608929ae9f9e0ea3b`. На момент записи новый CI для него ещё не подтверждён.
- PR #180 открыт; `main` не менялся. Merge запрещён до PASS всех обязательных проверок на одном актуальном SHA и ручной приёмки двух расследований.

### Следующие действия
1. Дождаться CI на диагностическом head.
2. По точному сообщению Modal Queue установить, почему focus target не возвращается после последнего окна.
3. По trace Visual Smoke определить, выбирается ли `case-001-partial` и отображается ли протокол.
4. Исправлять production только если диагностика подтвердит дефект игровой логики; не ослаблять проверки.
5. После полного PASS перейти к ручной приёмке case-001 и case-002. Третье дело пока не начинать.

---

# Контрольная точка — 30 ноября 2026 (board persistence audit: устранение гонки модального окна)

- На head `774d8ce2b8c8c0dbf56ad45b3bfc0f1ebe719b7b` подтверждены Quality Checks PASS (610/610), Quality Gate build-and-tests PASS, Responsive Audit PASS на 8 разрешениях (320×740, 360×780, 375×812, 390×844, 430×932, 768×1024, 1024×768, 1440×900), Thomas Promise Acceptance PASS.
- Browser Persistence в Quality Gate обнаружил timeout: стартовый scene-intro modal появлялся после проверки `isVisible()`, поэтому аудит иногда кликал вкладку доски до появления модального окна. Backdrop перехватывал pointer events.
- Исправлен только `scripts/board-persistence-audit.mjs`: теперь сценарий ожидает появление штатного scene-intro modal, нажимает его authored-кнопку `#modal-footer [data-bs-dismiss="modal"]` и ждёт полного закрытия до перехода на доску. Production logic не менялась, проверка не отключалась.
- Дополнительный code head: `1cb34bb696d263dd20b2b94db0239100976911ba`. На момент записи новый CI для этого SHA ещё не появился; исправление пока не считается подтверждённым.
- На предыдущем head Modal UX прошёл long-dialog и keyboard-focus шаги; выполнялась проверка очереди нарративных сообщений. Visual Smoke выполнял захват экранов; итоговый результат ещё не подтверждён.
- PR #180 остаётся открытым. Merge запрещён до PASS всех обязательных проверок на одном актуальном SHA.

### Следующие действия
1. Дождаться CI для `1cb34bb696d263dd20b2b94db0239100976911ba`.
2. Подтвердить Browser Persistence, Modal UX, Visual Smoke, Responsive Audit, Thomas Promise Acceptance и Quality на одном SHA.
3. Если остаются ошибки — исправлять по фактическим логам.
4. После полного PASS перейти к ручной приёмке обоих расследований. Третье дело пока не начинать.

---

# Контрольная точка — 30 ноября 2026 (исправление fixture для authored dialogue audit)

- На head `685fdac22f58c3c8fb051770d787650b337e2cc4` Promise Acceptance прошёл, но Quality Checks обнаружил одну ошибку в тестовом fixture: `this.memoryService.recordPromise is not a function`.
- Причина: authored-dialogue integration test проходит реальные варианты ответов, включая ответы с обещаниями, но mock memory service не предоставлял `recordPromise`.
- Исправлен только тестовый fixture в `tests/dialogue-claim-integration.test.mjs`: добавлен нейтральный `recordPromise() {}`. Production logic не менялась, проверка не ослаблялась.
- Новый head: `82f0dd835eecc5f41e0519af3ffca692dc537b44`.
- На новом head созданы шесть запусков CI: Quality Checks, Quality Gate, Modal UX, Visual Smoke, Responsive Audit и Thomas Promise Acceptance. На момент записи все ожидают runner; PASS пока не подтверждён.
- PR #180 открыт, merge gate остаётся закрытым до PASS всех обязательных проверок на одном SHA.

---

# Контрольная точка — 30 ноября 2026 (PR #180, исправление регрессий)

- PR #180 остаётся открытым; `main` не изменён. Текущий head: `c703569d5a396abbf8863bfa037a4ff31f98ade8`.
- На предыдущем исполнившемся head `6b39b0707019d7d041e86662b29d6581e10dd5f6` Responsive Audit и Thomas Promise Acceptance прошли; Quality, Quality Gate, Modal UX и Visual Smoke не прошли.
- Устранены подтверждённые причины:
  1. В `DialogueEngine` оба необязательных обращения к API памяти предыдущего дела теперь защищены optional chaining: `hasVisitedNode?.(...)` и `hasLongTermMemoryTagFromPriorCase?.(...)`.
  2. Modal queue audit теперь ожидает фактического восстановления фокуса после завершения Bootstrap transition, а не проверяет его в тот же момент, когда завершилось событие `hidden`.
  3. Board persistence audit закрывает ожидаемое стартовое сюжетное окно перед кликом по доске, чтобы тест не пытался взаимодействовать с фоновым экраном.
  4. Visual smoke проверяет семантический признак частичной концовки (`.ending-report--partial`), а не жёстко заданный текст заголовка.
- Для нового head `c703569d5a396abbf8863bfa037a4ff31f98ade8` GitHub Actions пока не вернул новых workflow runs. Поэтому эти исправления ещё НЕ подтверждены CI.
- Merge запрещён до PASS всех обязательных workflow на одном актуальном SHA и ручной приёмки обоих дел.

### Следующие действия

1. Получить запуск CI на head `c703569d5a396abbf8863bfa037a4ff31f98ade8`; проверить Quality, Quality Gate, Modal UX, Visual Smoke, Responsive Audit и Thomas Promise Acceptance.
2. Если останутся ошибки — исправлять по фактическим логам, не ослаблять проверки и не менять готовые механики ради прохождения тестов.
3. После полного PASS выполнить ручную приёмку case-001 и case-002, включая сохранение, продолжение и повторное прохождение.
4. Только после этого закрывать PR #180 и переходить к release checklist 1.0.
5. Третье расследование до завершения приёмки двух текущих не начинать.

---

# Аудит автоматической регрессионной приёмки — 23 ноября 2026

Проверен актуальный `scripts/visual-smoke.mjs` на `main` после PR #175 и #176. Важно не дублировать уже существующие сценарии: сквозная автоматизация обоих дел значительно шире, чем короткий smoke-тест.

### Уже покрыто автоматизацией

- Viewports: desktop **1440×900** и mobile **390×844**.
- Case-001: failed через реальный abandon flow в изолированном browser context; partial без признания; perfect через независимое признание Мэри и место спасения Блэквуда.
- Case-001: сохранение и восстановление найденных предметов, озарений, открытых объектов квартиры и ордера после полного reload.
- Case-002: failed через отдельный изолированный контекст; partial без полного признания; perfect через реальные диалоги бармена и Кейна, независимые улики и формальное признание.
- Case-002: reload после сбора улик и в середине разговора; восстановление того же NPC, диалога и узла без повторного вступления.
- Case replay/reset: новый run ID, пустой инвентарь, очистка незавершённого диалога, сохранение завершённой истории, достижений и репутации; переход ко второму делу.
- На PR #175 все три workflow прошли на одном SHA: Quality, Visual Smoke, Thomas Promise Acceptance. После merge PR #176 post-merge Quality PASS; GitHub Pages build/deployment PASS.

### Что остаётся до 1.0

1. Ручная игровая приёмка обоих расследований: последовательность действий, понятность целей и отсутствие тупиков, не выявляемых автоматическими сценариями.
2. Отдельная проверка сохранения/загрузки в состояниях доски дедукции, пересмотра гипотез, реконструкции алиби и допросов.
3. UX/арт-аудит desktop/mobile: читаемость, плотность интерфейса, прокрутка доски на узких экранах, модальные окна, доступность интерактивных элементов.
4. Финальная проверка повторных социальных последствий и идемпотентности наград; затем release checklist 1.0.

Не считать наличие автоматизированного маршрута доказательством ручной приёмки. Третье дело пока не начинать.

---

# Контрольная точка — 23 ноября 2026 (PR #175)

- PR #175 `fix: reset active investigation state and verify clean replay` объединён в `main` squash-коммитом `635a85c603ff8437879689ab810dcc8bcba3f375`.
- Новый `main`: `635a85c603ff8437879689ab810dcc8bcba3f375`.
- На одном PR head `1cc308eae4b3887f907c2435be91474bb932134c` прошли все обязательные проверки: Quality checks PASS, Visual Smoke PASS, Thomas Promise Acceptance PASS.
- Исправлен настоящий сброс активного расследования: очищаются незавершённый диалог, активный run и его временные счётчики; постоянная статистика, завершённые прохождения, достижения, репутация и история концовок сохраняются.
- ProgressTracker получил отдельный `resetActiveRun()`, который сбрасывает только текущую попытку и не обнуляет lifetime-статистику.
- Desktop/mobile Playwright smoke теперь завершает первое дело, повторно открывает его с новым run ID и пустым инвентарём, затем сбрасывает именно активное повторное прохождение. Проверяется сохранность постоянного прогресса и возможность открыть второе дело.
- PR #175 закрыт с merge. Третье расследование не начинать.

### Следующий этап — полная регрессионная приёмка двух расследований

1. Пройти case-001 и case-002 от чистого состояния до failed / partial / perfect концовок через реальные игровые маршруты.
2. Для каждого дела проверить save → reload → continue → resave в ключевых точках: диалог, улика/озарение, допрос, доска дедукции и финал.
3. Проверить повторное прохождение обоих дел: новый run ID, чистые улики и диалоги, отсутствие утечки локального состояния между делами.
4. Проверить идемпотентность наград, достижений, репутации, обещаний и памяти NPC на повторных событиях и после reload.
5. Отдельно провести UX/арт-приёмку desktop/mobile и собрать release checklist 1.0.
6. Не начинать третье дело до закрытия приёмки двух текущих расследований.

### Правила продолжения

- Все изменения — отдельными ветками и PR; не вливать до PASS Quality checks и Visual Smoke на одном SHA.
- После каждого этапа обновлять Roadmap и Handoff с точным head, результатами проверок и merge SHA.
- Критические сценарии должны проходить через настоящий UI, authored dialogue и штатные игровые события; не подменять их прямым вызовом внутренних методов.
- Сохранять уникальные ветки; удалять только подтверждённо слитые и неиспользуемые.

---

# Контрольная точка — 23 ноября 2026 (PR #173)

- PR #173 `test: verify Thomas remembers broken promises` объединён в `main` squash-коммитом `d681a26a5b6162bda5cb2879834319a7c2873802`.
- Текущий `main`: `d681a26a5b6162bda5cb2879834319a7c2873802`.
- На одном PR head `92a58bee9c057c8ab82c9ebf36a9ed3b9b113046` прошли все три проверки: Quality **592/592**, 0 failed; Visual Smoke PASS; Thomas Promise Acceptance PASS.
- Browser acceptance проходит два независимых пути в изолированных контекстах: обещание выполнено и обещание нарушено. Проверяются реальные UI-действия, изменение доверия, сохранение после reload и реакция Томаса при следующем разговоре.
- Исправлена проверка долговременной памяти после нового запуска дела: ожидается `past_broken_promise_opening`, а не локальный `promise_broken_opening`. Локальная память дела и память между расследованиями теперь проверяются отдельно.
- PR затрагивал только `.github/workflows/thomas-promise-smoke.yml` и `scripts/thomas-promise-smoke.mjs`; production gameplay logic не менялась.
- Post-merge Quality на `main`: syntax **110 JavaScript files PASS**, game-data validation PASS, unit tests **592/592 PASS**. Cleanup steps workflow завершены успешно.
- PR #173 закрыт с merge. Следующие действия не должны повторно создавать ту же браузерную проверку.

### Следующий этап — интеграционная приёмка и подготовка 1.0

1. Завершить проверку публикации GitHub Pages после merge.
2. Обновить Handoff: зафиксировать merge SHA, проверки и точку продолжения.
3. Провести повторную приёмку обоих расследований от чистого старта: failed / partial / perfect, сохранения, сброс и повторный запуск.
4. Проверить социальные последствия обещаний, отношений и репутации на повторных прохождениях; исключить дублирование наград и последствий.
5. Провести отдельный UX/арт-аудит desktop/mobile и собрать release checklist 1.0.
6. Не начинать третье дело до закрытия приёмки двух текущих расследований.

---

# Контрольная точка — 23 ноября 2026 (PR #172)

- PR #172 `test: cover Thomas promise resolution through real insight events` объединён в `main` squash-коммитом `7102a2a4ef909a1253048414da531311689e29f0`.
- Новый `main`: `7102a2a4ef909a1253048414da531311689e29f0`.
- Quality PASS: **592/592**, 0 failed.
- Visual Smoke PASS на том же PR head `deb3c7efa5fd0ebc5d412bb86d164c36272c9d1e`; screenshot job завершился успешно, desktop 1440×900 и mobile 390×844.
- Добавлена интеграционная регрессия в `tests/event-controller.test.mjs`: реальные `NPCMemoryService`, `Inventory`, `EventController`; признание Кейна оставляет обещание pending; только `thomas_family_protected` исполняет обещание, начисляет +6 доверия, память, репутацию и сохраняет состояние; повторное событие не дублирует награду.
- Изменения PR #172 — только тест; production gameplay logic не менялась.
- В `main` уже слиты PR #169, #170 и #171; #172 теперь также закрыт.

### Следующий этап — browser-level acceptance для обещания Томасу

Создать отдельный Playwright сценарий, который проходит реальный интерфейс дела №2 в изолированных browser contexts:
1. Начать чистый run дела №2 через штатный CaseController.
2. Через настоящие кнопки диалога пройти `greeting → he_saw → what_next → why_silent → protection`, дать обещание и проверить pending.
3. Сохранить исходное состояние и разделить его на независимые успешную и неуспешную ветви.
4. В успешной ветви организовать помощь Джо и получить от Томаса подтверждение безопасности семьи; проверить fulfilled, +6 trust, событие, репутацию, long-term memory и reload.
5. В неуспешной ветви завершить расследование без подтверждения; проверить broken, −8 trust, память, сохранение и повторный вход Томаса с учётом нарушения обещания.
6. Не засчитывать `full_confession_kane` или `joe_arranged_safe_lodging` как исполнение обещания; только персональное подтверждение `thomas_family_protected` является основанием.
7. Сделать отдельный workflow, чтобы тяжёлый сценарий не удлинял общий visual smoke. Артефакты — скриншоты обоих исходов.

### Критерии завершения этапа

- Browser scenario использует реальные диалоговые кнопки и штатные игровые события, а не вызывает resolve/settle напрямую.
- Успешный и нарушенный исходы идут в разных browser contexts от одного сохранённого состояния.
- Quality и Promise Smoke PASS на одном SHA перед merge.
- После завершения обновить Roadmap/Handoff с результатами и точным merge SHA.

После этого — ручная приёмка обоих расследований, повторное прохождение, UX/арт-аудит и release checklist 1.0. Третье дело пока не начинать.

---

# Контрольная точка — 23 ноября 2026 (PR #171)

- PR #171 `test: verify Joe's independent support advances staff protection` объединён в `main` squash-коммитом `e683a13d0446390db8cb87ce7146cac605edccc0`.
- Новый `main`: `e683a13d0446390db8cb87ce7146cac605edccc0`.
- Quality checks PASS: **591/591**, 0 failed.
- Visual Smoke PASS на том же PR head `921c9a8db1b5f508a2d78922473534b132a178df`; desktop 1440×900 и mobile 390×844. Артефакт скриншотов: `ghost-signal-visual-smoke` (artifact 14808725782).
- Добавлена service-level регрессия: Joe выполняет самостоятельную проверку Томаса и продвигает `protect_staff` без предварительной угрозы детектива. Проверяется реальная конфигурация отношений дела №2 и выполнение `joe-checks-thomas`.
- Изменён только тестовый файл `tests/npc-relationship-service.test.mjs`; игровая логика не менялась.
- PR #169 (документация), #170 (логика безопасного размещения), #171 (независимая поддержка Джо) закрыты с merge.

### Следующий обязательный этап — сквозная приёмка обещания Томасу

1. Подготовить отдельный чистый браузерный прогон дела №2, не затрагивая основное сохранение.
2. В настоящем UI открыть ветку Томаса, выбрать обещание и проверить запись `thomas-family-protection` через `DialogueEngine.selectAnswer`.
3. Проверить, что `full_confession_kane` само по себе не исполняет обещание.
4. Пройти реальный путь помощи Джо и безопасного размещения; предложение укрытия не считать доказательством фактической защиты.
5. Получить отдельное подтверждение `thomas_family_protected` и проверить `fulfilled`, +6 доверия, долгосрочную память, отсутствие повторной награды и сохранение после reload.
6. В отдельном чистом прогоне оставить обещание невыполненным, завершить дело и проверить `broken`, −8 доверия, память NPC и идемпотентность.
7. Проверить, что оба исхода не подменяют доказательства вины Кейна и не раскрывают личные данные семьи.

После этого — повторные прохождения обоих расследований, ручная приёмка desktop/mobile, UX/арт-аудит и release checklist 1.0. Третье дело не начинать.

### Правила продолжения

- Все изменения — отдельными ветками и PR; не вливать до PASS Quality checks и Visual Smoke на одном SHA.
- После каждого этапа обновлять Roadmap и Handoff с точным head, результатами проверок и merge SHA.
- Не менять игровую механику ради упрощения теста; критический путь должен проходить через authored dialogue и штатные игровые события.
- Сохранять уникальные ветки; удалять только подтверждённо слитые и неиспользуемые.

---

# Контрольная точка — 23 ноября 2026 (PR #168)

- PR #168 `test: cover Thomas promise through case completion` объединён в `main` squash-коммитом `443e3543cd9bf12dc7d3e1b84aa84b8db5849af6`.
- Quality checks PASS: **588/588**, 0 failed. Visual Smoke PASS на том же head `0bce0a8119b4ed797d2c7ef5aca0a4b1579a7363` (desktop 1440×900 и mobile 390×844).
- Добавлена интеграционная регрессия реального `EventController` с `NPCMemoryService` и `ReputationSystem`: события `case:solved` и `case:failed`, broken-статус, доверие, долгосрочная память, репутация фракций, save/load и защита от повторных событий.
- Изменён только тестовый файл `tests/event-controller.test.mjs`; игровая логика не менялась.
- **Следующий обязательный шаг:** браузерная приёмка положительного маршрута обещания: дать обещание Томасу в UI, получить полное признание Кейна, пройти через реальную поддержку Джо, получить отдельное подтверждение Томаса о прибытии матери, проверить `fulfilled`, память и save/load.
- Затем отдельный отрицательный браузерный маршрут: не обеспечить защиту, завершить дело и проверить `broken` и социальные последствия без изменения установленного виновного.
- После этого — повторные прохождения, ручная приёмка обоих дел и UX/арт-аудит. Третье дело не начинать.
- Все изменения — отдельными ветками и PR; не вливать до PASS Quality checks и Visual Smoke на одном SHA.

---

# Контрольная точка — 23 ноября 2026 (PR #165)

- PR #165 `test/thomas-promise-fulfillment-lifecycle` объединён в `main` squash-коммитом `205bbf9bb273c2643a1ab35ad1413c8591ddc509`.
- Quality checks PASS и Visual Smoke PASS на одном head `27089d4fe51270c1d140b30ba9011e0ba53d6260`.
- Добавлен регрессионный тест: обещание Томасу создаётся через реальный путь выбора ответа; признание Кейна не исполняет его; только `thomas_family_protected` исполняет обещание; повторное подтверждение не начисляет доверие дважды; статус, доверие и долгосрочная память переживают save/load.
- **Следующий обязательный шаг:** браузерная приёмка положительного маршрута обещания: дать обещание Томасу, получить признание Кейна, организовать укрытие через Джо, отдельно подтвердить прибытие матери у Томаса и проверить `fulfilled` + последующую память NPC.
- Затем отдельный отрицательный маршрут: не обеспечить защиту, завершить дело и проверить `broken` без изменения установленного виновного. После этого — повторные прохождения и ручная приёмка обоих дел.
- Третье дело не начинать. `main` напрямую не редактировать; все следующие изменения — отдельными ветками и PR.

---

# Ghost Signal — аудит и план рефакторинга

Обновлено: 2026-11-22 · PR #128–#163 интегрированы в main; сквозная браузерная цепочка признания Кейна завершена

> Ниже — единственный актуальный план версии 1.0. Исторический журнал после текущего среза сохранён как архив; старые числа тестов и статусы относятся к датам записей.

## Актуальный срез — 22 ноября 2026

- **main:** PR #128–#142 и #144–#147 интегрированы. PR #138 закрепляет два независимых условия идеальной концовки; PR #139 исполняет реальный `AlternateEndings` и проверяет все три исхода. PR #135 (`67539ae`) проверяет маршрут «три улики → звонок сержанта → ордер → квартира → стол Виктории»; PR #136 (`8bbe67b`) добавляет сохранение раскрытых объектов; PR #137 (`6ccca45`) проверяет осмотр всех четырёх объектов квартиры на desktop/mobile.
- **PR #135:** Quality checks PASS и Visual smoke PASS (desktop/mobile). Проверяются получение ордера через диалог, ожидание открытия квартиры, переход через карту, получение фотографий слежки и озарения.
- **PR #136:** Quality checks PASS и Visual smoke PASS (desktop/mobile). Проверяются цепочка «шкаф → ключ → зеркало → скрытый сейф → дневник», дополнительная улика дверной цепочки и восстановление открытых объектов после полной перезагрузки. Регрессионный тест покрывает восстановление `revealedObjectsByLocation` в App bootstrap.
- **Последний интегрированный коммит:** `c0b91b470c14436aa808467b42fbf92ed514cb3a` (PR #163). PR #148–#159 и PR #161–#163 интегрированы; PR #162 закрыт без merge как устаревший дубль.
- **PR #137:** Quality checks PASS и Visual smoke PASS (desktop/mobile). Проверены стол Виктории, книжный шкаф, закрытый сейф и фоторамка; после осмотра сохранены найденные фотографии и озарение.
- **PR #138:** merged. Регрессионный тест фиксирует два независимых условия идеальной концовки: полное признание Мэри и отдельное получение места, где удерживают Блэквуда.
- **PR #139:** merged. Исполняемые тесты реального `AlternateEndings` подтверждают идеальную концовку при двух условиях, частичную при достаточных уликах без признания и провал ниже порога.
- **PR #140:** merged. Quality checks PASS и Visual smoke PASS. Проверены неудачные/успешные прохождения, идемпотентность по стабильному `runId`, сохранение смешанной истории и повторное прохождение с разными концовками.
- **PR #141:** merged. Проверяет получение первого достижения за концовку, достижение за две разные концовки, исключение провалов/дубликатов и сохранение разблокировок после save/load.
- **PR #142:** merged. Quality checks PASS и Visual smoke PASS. Исправлено двойное начисление репутации: применяется только бонус выбранной концовки, старый вызов без параметра сохраняет стандартные +15.
- **PR #145 — полный браузерный маршрут доказательств дела №2:** слит squash-коммитом `52388b045f32154ac08ae29ae0fd242dd635f360`. Quality checks PASS (**564/564**), Visual Smoke PASS на desktop 1440×900 и mobile 390×844. Реальный UI проверяет сбор аптечной записи и фотографии, отказ дедукции без независимого подтверждения, получение материалов Лоры через диалог, успешную дедукцию и финальное состояние дела.
- **PR #146 — три концовки дела №2:** слит squash-коммитом `b10ccd9e8f6259442262c3573d5aa88d4f6b9589`. Quality checks PASS (**569/569**), Visual Smoke PASS (desktop/mobile). Реальный `AlternateEndings` проверен на идеальный исход через полное признание Кейна, частичный исход при четырёх уликах, провал ниже порога, защиту решённого дела от провала и сохранение последствий обещаний NPC.
- **PR #147 — полное браузерное прохождение идеальной концовки дела №1:** слит squash-коммитом `1cdf8c5555203ef714385d32dc05858012b96cb6`. Quality checks PASS (**572/572**), Visual Smoke PASS на desktop 1440×900 и mobile 390×844. Playwright проходит восстановление сохранения, сбор улик, осмотр дневника из инвентаря, звонок и полное признание Мэри, раскрытие местонахождения Блэквуда, правильную дедукцию и идеальную концовку; затем проверяет сброс дела и запуск/сохранение второго расследования. Исправлено применение `interactions.examine.givesInsight` при осмотре предмета в инвентаре; добавлены три регрессионных теста.
- **PR #144 — контекст провала:** слит в `main` коммитом `39621d2`. `case:failed` передаёт в `ReputationSystem.caseFailed` разрешённые данные дела с `id` и `title`, а не только event payload `{ caseId }`. Регрессионный тест проверяет канонический объект дела и защиту от повторного начисления при повторном событии. Quality checks PASS (**564/564**), Visual Smoke PASS (desktop 1440×900 и mobile 390×844; старт дела, сбор улик, ордер, квартира, сохранение/загрузка, сброс дела и возобновление второго дела). Дублирующий PR #143 закрыт без слияния.
- **PR #129 — браузерный сбор улик дела №2:** Quality checks PASS и Visual smoke PASS. Playwright проверяет осмотр опрокинутого стакана, обнаружение пузырька с ядом, озарение о цианиде, сбор красного шарфа, соответствующее озарение и восстановление всех предметов/озарений после полной перезагрузки.
- **PR #130 — достижимость обязательных материалов:** Quality checks PASS и Visual smoke PASS. Добавлены проверки, что обязательные предметы обвинения имеют источники в доступных локациях, независимое подтверждение Лоры достижимо через граф диалога, а судебный ордер выдаётся достижимым узлом сержанта.
- **PR #134 — браузерный сбор улик дела №1:** Quality checks PASS и Visual smoke PASS (desktop/mobile). Проверяется сбор журнала, записки и обломка проволоки, появление озарений, обработка автономного входящего звонка и восстановление доказательств после перезагрузки. Тест корректно завершает входящий звонок штатной кнопкой перед навигацией.
- **PR #133 — закрытые локации дела №1:** Quality checks PASS (541/541) и Visual smoke PASS. Анализ достижимости учитывает `nightOnlyItems`, проверяет источник каждого предмета-разблокировщика и цепочку «переулок → ночной чемодан → билет → вокзал». Дополнительно проверяется, что дело даёт три собираемые улики для ордера и что достижимая ветка сержанта действительно выдаёт `search_warrant`.
- **PR #132 — достижимость условий ордера дела №2:** Quality checks PASS и Visual smoke PASS. Проверяется наличие трёх разных собираемых улик, порог `evidence_count:3` в стартовом диалоге сержанта и связанная цепочка до выдачи `search_warrant`.
- **PR #131 — подсчёт улик для судебного ордера:** Quality checks PASS и Visual smoke PASS. `evidence_count:N` учитывает уникальные собранные предметы с `isEvidence`, в том числе уже размещённые на доске; инструменты и дубликаты не засчитываются. Формулировка сержанта теперь обещает три разные улики, а не независимые источники.
- **Сохранения:** версионирование схемы, последовательные миграции, резервная копия до преобразования, восстановление из backup и защита от downgrade уже интегрированы.
- **Ограничение:** автоматические smoke и структурные проверки подтверждают конкретные маршруты, но не заменяют полное ручное прохождение обоих расследований через интерфейс до каждой концовки.

## План версии 1.0 — фиксированный приоритет

1. **[~] Полное прохождение двух дел.** `scripts/visual-smoke.mjs` проверяет через реальный UI все три исхода дела №1 и все три исхода дела №2: failed/partial маршруты, а также полное признание Кейна с reload посреди допроса и идеальной концовкой (PR #163, Quality + Visual Smoke PASS на точном head `6235619390ff7736c259804363a2bb92edc287cc`, merge `c0b91b4`). Остаются: сквозной браузерный маршрут исполнения/нарушения обещания Томасу с проверкой социальной памяти после завершения дела, повторные прохождения и ручная приёмка от чистого старта до финала. До завершения этого пункта третье дело не начинать.
2. **[ ] Художественный и UX-аудит.** Проверить меню, экран выбора дела, карту, доску, журнал, диалоги, архив и мобильные размеры. Приоритет: понятность действий без догадок, читаемость текста, единый нуарный стиль, контраст, фокус клавиатуры, масштабирование и отсутствие обрезанного содержимого. CSS-композиции не выдавать за финальные иллюстрации.
3. **[ ] Интерактивная реконструкция преступления.** Игрок вручную выстраивает последовательность событий только из обнаруженных свидетельств. На каждом элементе явно различать подтверждённый факт, версию и неизвестное; сохранять диапазоны времени и происхождение источника. Порядок событий сам по себе не доказывает причинность.
4. **[ ] Контекстные допросы по реконструкции.** Разрешить предъявлять NPC конкретные противоречия из реконструкции. Реакция зависит от знания, источника, доверия и готовности сотрудничать; отказ, сомнение или частичное уточнение допустимы. Не добавлять автоматическое признание и «правильный ответ».
5. **[ ] Постепенная декомпозиция `app.js`.** Выносить по одной ответственности за раз, сохраняя совместимость классических скриптов, порядок инициализации, адаптеры и контролируемую очистку подписок. После каждого шага — тесты и visual smoke.
6. **[ ] Приёмка релиза 1.0.** Проверить чистый запуск, старые и новые сохранения, локальную/облачную синхронизацию и конфликты, мобильную версию, доступность, отсутствие ошибок консоли, README и инструкции запуска. Зафиксировать известные ограничения и тег релиза.
7. **[ ] Подготовка расширения после 1.0.** Только после приёмки двух текущих дел начать третий case pack. Новые подсистемы должны быть изолированы, иметь безопасное начальное состояние, стабильные события/API и явную миграцию схемы. Не менять смысл существующих полей и не выполнять destructive migrations.

## Правила объёма

- Версия 1.0 содержит **два полноценных расследования**. Новое дело, крупная механика или необязательная мета-система не добавляются до закрытия приёмки.
- Любой дефект фиксируется тестом; изменение нарратива обязано сохранять причинно-следственную логику, временную последовательность и происхождение знаний NPC.
- Не выдавать игроку готовый вердикт по одному признаку. Доказательства могут подтверждать, ослаблять или оставлять гипотезу открытой.
- После каждого этапа обновлять этот файл и `docs/SESSION_HANDOFF.md`: что сделано, чем проверено, что осталось.
- Удалять ветки и графические ресурсы только после проверки достижимости/использования. Не удалять незавершённую работу ради косметической уборки.

## Исторический журнал

## Текущее состояние

- Статическое приложение на HTML, CSS и JavaScript; сборщик и ES modules пока не используются.
- Главный координатор — `assets/js/core/app.js`; его декомпозиция остаётся отдельной задачей.
- Игровые системы уже выделены по областям: время, локации, инвентарь, доска, NPC, диалоги, мини-игры, прогресс, погода, сохранения и цепочки улик.
- В игре два дела. Сценарные данные вынесены в отдельные файлы, а проверки теперь анализируют ссылки и достижимость веток.
- Полноценных растровых иллюстраций локаций пока нет. Текущий атмосферный слой — CSS-композиция, а не финальная графика.

## Исправлено в ветке `refactor/foundation-quality-pass`

### Игровой процесс и сохранения

1. Завершение дела корректно обновляет раскрытые дела, статистику, звания, репутацию и достижения. Повторное событие не начисляет награды повторно.
2. Подсказки и попытки дедукции учитываются в статистике.
3. Порог улик определяется данными конкретного дела, а не одной жёстко заданной цифрой.
4. Снятые с доски улики возвращаются в доступный пул инвентаря; сброс доски также возвращает их.
5. Время начала расследования, подсказки и попытки сериализуются.
6. При несовпадении версии сохранения старый маркер не перезаписывается без миграции.
7. Для сохранений добавлены revision/timestamp. При конфликте с активным расследованием облачная версия сохраняется отдельно, игрок выбирает локальную или облачную копию. После восстановления облака все игровые системы пересоздаются полной перезагрузкой.
8. Автоматического слияния двух параллельно изменённых сохранений пока нет; клиентские часы могут отличаться.

### Нарратив и логика дел

1. Первое дело начинается в 20:00, что согласуется с вечерним прологом, сменой портье и ночными уликами.
2. Второе дело начинается в 00:30. Время, пролог, состояние бара и доступность NPC согласованы с расследованием после полуночи.
3. Во втором деле уточнено, что Анна не покидала бар после ссоры: она отошла к стойке. Её свидетельства теперь не противоречат показаниям бармена и Евы.
4. Блэквуд остаётся жив после отравления. История и концовка описывают покушение на убийство, а не состоявшееся убийство.
5. Смена содержимого пузырька Кейном получила понятную последовательность: он поднимает его через салфетку, уходит в уборную, подменяет содержимое и оставляет пузырёк под столом, чтобы подозрение пало на Анну.
6. Источник фотографии из бара объяснён: это контактный отпечаток фотографа, снимавшего вечернее мероприятие. Снимок сам по себе не объявляется окончательным доказательством — он подтверждает показания свидетелей.
7. Для второго дела добавлена отдельная квартира Анны, её NPC появляется дома, а записка с угрозой получается осмотром письменного стола. Доступ к квартире и банковским документам привязан к судебному ордеру.
8. Диалог сержанта и описание ордера обобщены: один и тот же механизм работает для квартиры и защищённых документов по разным делам.
9. Исправлено условие конфронтации с Мэри: теперь оно требует озарение, которое портье действительно может дать.
10. Условия цепочек улик приведены к реально получаемым предметам и озарениям. Дублирующие inline-цепочки удалены: канонические определения находятся в `case-001/evidence.js` и `case-002/evidence.js`.

### Системы расследования

1. NPCManager учитывает активное дело при выборе специального диалога. Диалог бармена второго дела теперь действительно выбирается, а контекст сохраняется при загрузке сохранения.
2. NPC без рабочей смены появляются в своих домашних локациях; это исправляет в том числе Анну и Викторию.
3. LocationManager объединяет стандартные предметы локации с объектами всех сцен активного дела и не дублирует их. Ночные объекты доступны только ночью.
4. Пузырёк с ядом теперь можно получить игровым способом при осмотре опрокинутого стакана.
5. EvidenceChainSystem загружает зарегистрированные цепочки из реестра, сохраняет завершённые цепочки и восстанавливает их при продолжении игры.
6. AlternateEndings использует зарегистрированные концовки, выбирает идеальную/частичную/неудачную по фактическим условиям и показывает текст игроку.
7. Концовки двух дел получили уникальные ключи реестра. Их бонусы репутации и разблокировки теперь применяются.

### UX и инженерная база

- Добавлена CSS-панель локаций с атмосферным освещением по типу места и времени суток. Это временный визуальный слой до создания полноценных иллюстраций.
- Восстановлено масштабирование страницы.
- Добавлены видимый клавиатурный фокус и поддержка `prefers-reduced-motion`.
- Добавлены автоматические проверки синтаксиса, ссылок, доступности предметов, источников озарений, расписаний NPC, маршрутизации диалогов, достижимости узлов, цепочек улик и концовок.
- Добавлены модульные регрессионные тесты.

## Проверки на последнем подтверждённом CI

- `npm run check` — синтаксис 96 JavaScript-файлов.
- `npm run validate:data` — 2 дела, 14 локаций, 13 NPC, 61 предмет, 14 диалогов.
- `npm test` — 35 тестов, 35 успешных.
- GitHub Actions выполняет проверки для ветки рефакторинга и PR в `main`.

## Следующие приоритеты

### 1. Ручной игровой прогон

- Пройти оба дела с чистым сохранением от пролога до концовки.
- Проверить расписания NPC и переходы через полночь.
- Проверить получение ордера, доступ к квартире Анны и банку.
- Проверить все три цепочки улик в каждом деле.
- Убедиться, что финальная дедукция и концовка соответствуют реально собранным доказательствам.
- Проверить поведение после сохранения/перезагрузки посреди расследования.

### 2. Визуальная переработка

- Создать настоящие фоновые иллюстрации для ключевых локаций: отель, бар, переулок, квартира Анны, аптека, редакция, офис Кейна.
- Подготовить портреты NPC, документы, улики и предметы в едином нуарном стиле.
- Переработать доску улик, карту, карточки дел и диалоги в единую дизайн-систему.
- Не выдавать CSS-заглушки за готовую иллюстрацию.

### 3. Архитектура

- Разделить `app.js` на координаторы навигации, расследования, сохранений, UI и аудио.
- Убрать побочные эффекты из рендереров.
- Ввести контролируемый жизненный цикл подписок и таймеров.
- Постепенно перевести глобальные скрипты на ES modules.

### 4. Надёжность и безопасность

- Реализовать последовательные миграции сохранений и резервные копии перед преобразованием.
- Добавить безопасную стратегию объединения локальных и облачных изменений.
- Централизовать HTML-экранирование и отказаться от вставки недоверенных данных через `innerHTML`.
- Проверить Firebase Firestore/Storage rules в Firebase Console; клиентская конфигурация сама по себе не является серверным секретом.

## Архитектурный этап: контроллеры App (2026-11-13)

### Выполнено

1. Создан `NavigationController`: навигационные кнопки, экраны, вкладки, клавиатура и горячие клавиши отделены от App.
2. Сохранены адаптеры App для старых точек вызова, поэтому игровые системы пока не зависят от нового расположения логики.
3. Создан `SaveController`: единая точка сериализации прогресса и вызова локального StorageManager.
4. Облачная синхронизация намеренно остаётся в SyncManager — не смешиваем локальную запись и сетевую координацию.
5. Добавлены 9 тестов контроллеров: навигация/вкладки/клавиши, сериализация/запись и жизненный цикл подписок/таймеров.
6. Оба контроллера подключены перед `app.js` в HTML.
7. Создан `EventController`: 31 подписка App и два периодических таймера автосохранения/облачной синхронизации вынесены из App. Контроллер защищён от повторного bind и умеет освобождать подписки и таймеры через `dispose()`.

### CaseController — выполненный первый срез (2026-11-13)

1. Добавлен `CaseController` для App-facing выбора, запуска и продолжения дела; `CaseManager` сохраняет владение состоянием и правилами самого расследования.
2. `App.loadCase` оставлен адаптером, поэтому существующие вызовы из EventController, NavigationController и UI не изменены.
3. Неизвестное дело, отсутствующая готовность систем и отказ CaseManager не переключают экран и не записывают некорректный activeCase.
4. Продолжение активного дела не вызывает повторный `CaseManager.loadCase` и не сбрасывает собранные улики/время/события.
5. Добавлено 5 тестов: новое дело, продолжение, неизвестный ID, отказ менеджера и вызов до инициализации.
6. CI: 96 JS-файлов, валидатор данных прошёл, тесты 35/35.

### Следующие безопасные извлечения

- EventController: подписки App на игровые события, с управляемым жизненным циклом подписок.
- CaseController: следующий безопасный срез — сброс и orchestration концовок, только после картирования событий и тестов.
- Затем — разделение инициализации систем на composition/bootstrap-функции.
- Не превращать App в тонкий прокси без необходимости: он остаётся корнем композиции, а контроллеры получают только требуемые зависимости.

### Проверка

- Синтаксис: 94 JavaScript-файла.
- Игровой валидатор: 2 дела, 14 локаций, 13 NPC, 59 предметов, 14 диалогов.
- Тесты: 37/37 успешно.

## Narrative continuity pass (2026-11-13)

### Исправлено

1. В деле №2 убрано преждевременное «по его признанию» из главы 5: до допроса Кейна игрок видит реконструкцию по уликам и противоречие его алиби показаниям Евы и официанта. Признание остаётся в главе 6.
2. В деле №1 устранена логическая дыра запертой комнаты: теперь игрок может осмотреть цепочку двери, найти обломок загнутой проволоки и понять, как цепочку закрыли снаружи.
3. Добавлен условный вопрос Мэри о механизме цепочки. Она объясняет трюк только если игрок предварительно обнаружил зацепку.
4. Дополнительная улика включена в комнату и её вступительное выделение; порог события и частичной концовки увеличен с 5 до 6, чтобы количество требуемых улик не снизилось.
5. Добавлены регрессионные тесты хронологии признания и физического объяснения запертой комнаты.

### Проверка

- Синтаксис: 96 JavaScript-файлов.
- Игровой валидатор: 2 дела, 14 локаций, 13 NPC, 61 предмет, 14 диалогов.
- Тесты: 37/37 успешно.

## NPC Memory + предъявление улик + противоречия (2026-11-13)

### Реализовано

1. Создан `NPCMemoryService` с изоляцией данных по делу и NPC: история узлов диалога, ответы игрока, число разговоров, доверие 0–100, предъявленные улики и утверждения персонажей.
2. Сервис безопасно принимает старые сохранения без `npcMemoryData`; данные входят в SaveController snapshot и сохраняются при событии `npc:memory_changed`.
3. DialogueEngine записывает начало диалога, посещённые узлы, выбранные ответы и явные утверждения из narrative data.
4. Доверие меняется предсказуемо: спокойный ответ +1, агрессивный −3; диапазон 0–100.
5. ClaimRegistry пока реализован внутри NPCMemoryService: сравниваются только утверждения с одинаковым topic и различным нормализованным value. Совпадающие показания не считаются противоречием.
6. В деле №2 Томас и бармен фиксируют присутствие Кейна в критический промежуток; Кейн заявляет, что ушёл до отравления. Если у игрока есть прямое показание Томаса, доступно условное предъявление противоречия и ветка `kane_alibi_broken`.
7. В интерфейс звонка/диалога добавлен выбор и предъявление собранных улик. NPC помнят предъявленные предметы; повторное предъявление одному NPC блокируется. Реакции задаются через `evidenceReactions` в данных диалога.
8. Улики доступны для предъявления даже после размещения на доске расследования.
9. Карточки NPC показывают доверие, число разговоров и число предъявленных улик.
10. Исправлены случайные англоязычные слова в русских репликах официанта и бармена.
11. Добавлены 11 тестов памяти, диалоговой интеграции, противоречий, реакции на улику и сохранения.

### Ограничения и следующие улучшения

- Сейчас claims задаются вручную в данных диалогов; не пытаться извлекать факты из произвольного текста автоматически.
- Контрпротиворечие работает только при совпадении нормализованного topic; семантический NLP-поиск не добавлен намеренно, чтобы избежать ложных обвинений.
- Журнал показаний и ручное сопоставление реализованы в BoardUI/NPCMemoryService; следующий этап — вынести ClaimRegistry/ContradictionEngine в отдельный класс и добавить отдельный просмотр источников/истории предъявлений.
- Следующий этап: полноценные варианты реакции NPC на уровень доверия и историю предыдущих предъявлений; сейчас trust записывается и отображается, но не меняет весь граф диалога автоматически.
- Провести ручной браузерный прогон: получить показания Томаса, Джо и Кейна; сопоставить пару на доске; подготовить и предъявить противоречие; проверить реакцию Кейна и сохранение после перезагрузки.

### Проверка

- Синтаксис: 97 JavaScript-файлов.
- Валидатор: 2 дела, 14 локаций, 13 NPC, 61 объект, 14 диалогов.
- Тесты: 48/48 успешно.

## Правила безопасной работы

- Работать в отдельной ветке и открывать PR; не менять `main` напрямую.
- Не удалять старые данные/ассеты без доказательства, что они не используются.
- Любое изменение формата сохранения сопровождать миграцией и тестом старого формата.
- Не объединять PR без подтверждения владельца проекта.


## Дополнительная проверка сохранений и сквозных сценариев (2026-11-13)

1. Восстановление дела теперь использует `progress.activeCase` как источник истины, если снимок `caseData` отсутствует или относится к другому делу. При несовпадении старые события, посещённые локации и счётчик улик не переносятся в другое дело.
2. При восстановлении заново проверяются условия разблокировки. Полученный ранее ордер не теряется только из-за неполного снимка CaseManager.
3. Если сохранение не содержит активных NPC или хранит список от другого дела, список контактов восстанавливается из актуальных данных дела.
4. Завершённые цепочки улик не переносятся между делами при несовпадении ID активного дела.
5. Начало нового дела сбрасывает предыдущую локацию перед переходом к стартовой точке, поэтому время не расходуется на переход из прошлого дела.
6. Добавлен `GameTime.setTime()`: изменение стартового времени дела теперь уведомляет часы, интерфейс и подписанные игровые системы.
7. Создан `tests/game-flow.test.mjs`: он загружает реальные data-скрипты из `index.html` и проверяет оба дела совместно с CaseManager, LocationManager, Inventory, NPCManager, EvidenceChainSystem и AlternateEndings. Проверяются стартовые часы, сцены, контакты, получение пузырька с ядом, цепочки улик и выдача ордера.
8. После подключения обработчиков событий цепочки повторно проверяются при старте дела и восстановлении сохранения: уже собранные до перезагрузки доказательства больше не остаются незамеченными.

### Подтверждённые проверки после этих изменений

- Синтаксис: 92 JS-файла.
- Игровой валидатор: 2 дела, 14 локаций, 13 NPC, 59 предметов, 14 диалогов.
- Тесты: 21 успешно, 0 ошибок.
- Интеграционные тесты используют реальные данные обоих расследований, но не заменяют ручной браузерный прогон интерфейса.

## Журнал показаний и ручное предъявление противоречий (2026-11-13)

### Реализовано

1. NPCMemoryService обновлён до версии 2; новые claims хранят источник, место, временную метку/описание времени, обстоятельства и timestamp записи.
2. Добавлен API журнала: `getStatements`, `getStatementById`, `compareStatements`. Сравнение различает совпадение показаний, разные темы и несовместимые значения.
3. Добавлен per-case state для подготовленного предъявления и уже предъявленных пар. Повторная попытка той же пары тому же NPC блокируется; подготовка и история переживают save/load.
4. На доске расследования появился журнал свидетельских показаний и ручной интерфейс выбора двух записей.
5. После корректного сравнения игрок выбирает одного из двух источников и подготавливает предъявление.
6. Во время разговора с выбранным NPC CallInterface показывает отдельную кнопку предъявления; DialogueEngine применяет data-driven реакцию и сохраняет результат.
7. В деле №2 Кейн отвечает на предъявленные несовместимые показания: признаёт возвращение в зал, но пытается отрицать подход к столику. Выдаётся `kane_alibi_broken`.
8. Убрано автоматическое уведомление о найденном конфликте, чтобы не подсказывать решение до самостоятельной дедукции.
9. Добавлены проверки provenance, сравнений, подготовки, сохранения, однократности и интеграционного ответа Кейна.

### Проверки

- Синтаксис: 97 JavaScript-файлов.
- Валидатор: 2 дела, 14 локаций, 13 NPC, 61 объект, 14 диалогов.
- Тесты: 52/52 успешно.
- Ручной браузерный прогон пока не выполнен.

### Следующие улучшения

- Добавить отдельную карточку источника: полный фрагмент диалога, дата/время фиксации, история изменений показания.
- Дать игроку возможность отмечать показания как подтверждённые/сомнительные с пояснением, не превращая это в автоматический вердикт.
- Вынести ClaimRegistry и ContradictionEngine из NPCMemoryService, когда появится больше дел и типов утверждений.
- Добавить реакцию NPC на доверие и уже предъявленные доказательства.

## Психология NPC и намеренная ложь (2026-11-13)

### Реализовано

1. NPCMemoryService v3 добавляет к per-case памяти давление и список раскрытых намеренных лжей. Старые snapshots версии 2 нормализуются при чтении; чтение неизвестного NPC не создаёт фиктивную запись.
2. Эффекты ответов теперь data-driven: tone задаёт базовое изменение доверия/давления, а конкретный ответ может задать `trustDelta` и `pressureDelta`.
3. NPC definitions дела №2 получили индивидуальные пороги открытости/давления и локализованные подписи состояний. Карточки NPC отражают вычисленное состояние и число раскрытых лжей.
4. DialogueEngine поддерживает числовые условия доверия/давления, условия раскрытой лжи/психологического состояния и композиции `all:`/`any:`.
5. Томас требует достаточного доверия и низкого давления, прежде чем оформить официальные показания. При неподходящем состоянии он откладывает решение, не теряя возможность вернуться к разговору.
6. Умышленная ложь должна быть явно помечена в narrative claim. Предъявление такого claim источнику регистрирует `lie_exposed` и повышает психологическое давление. Обычные противоречия сами по себе не маркируются как ложь.
7. Для Кейна помечено намеренно ложное алиби; варианты допроса после предъявления зависят от раскрытия этой лжи и давления.
8. Добавлены регрессионные тесты миграции, психологических эффектов, сценарных условий и двух исходов разговора с Томасом.

### Ограничения

- Профили и умышленность лжи задаются вручную в данных. NLP-детектор лжи не используется.
- Давление пока не является универсальной системой: его эффекты применяются там, где сценарий явно использует соответствующие условия.
- Следующий этап: использовать психологические профили и давление в большем количестве NPC-диалогов; добавить память о невыполненных обещаниях и последствиях угроз.
- Не показывать игроку внутренние числа давления: UI сообщает только художественное состояние персонажа.

## Долговременные обещания NPC (2026-11-13)

- `NPCMemoryService` обновлён до версии 4. У каждой записи NPC теперь есть массив `promises`; старые версии автоматически получают пустой массив при нормализации.
- Выбранный ответ диалога может содержать data-driven поле `promise`. Обещание фиксируется только после фактического выбора игроком, а не при просмотре узла/варианта.
- Поддерживаются условия исполнения: `case_solved`, `insight_gained`, `item_acquired`. Обещания сохраняются вместе с per-case памятью и переживают перезапуск.
- EventController связывает обещания с игровыми событиями: получение insight/предмета исполняет соответствующее обещание; при закрытии дела оставшиеся обещания завершаются. Успешное закрытие исполняет обещание типа `case_solved`; провал дела нарушает все оставшиеся обещания.
- Исполненное обещание повышает доверие (настраивается в данных, по умолчанию +3) и немного снижает давление. Нарушенное снижает доверие (по умолчанию -6) и повышает давление. Итог и причина сохраняются в истории NPC.
- NPCManager передаёт список обещаний в карточки контактов. UI показывает последние два обещания со статусами «Ожидает», «Выполнено», «Нарушено».
- В деле №2 Томасу можно пообещать безопасность семьи и прекращение угроз Кейна. Обещание фиксируется только при выборе ветки поддержки; исполнение привязано к insight `full_confession_kane` (идеальная концовка), а не к любому закрытию дела. Частичное закрытие без полного признания нарушает обещание.
- Автотесты покрывают запись, дубликаты, сохранение/загрузку, исполнение по insight и предмету, завершение по исходу дела, нарушение обещаний и интеграцию с EventController.
- Ограничение текущего среза: нет календарных дедлайнов и отдельного UI-журнала обещаний; обещания закрываются при событиях, явно заданных в сценарии, или при завершении дела.


### Следующие шаги после обещаний

1. Добавить обещания с конкретным сроком/игровым условием, не используя реальные таймеры.
2. Дать NPC возможность передавать друг другу только те факты о детективе, свидетелями которых они могли стать или которые им сообщили.
3. Версионировать показания: новые доказательства могут изменить формулировку/уверенность, но не стирать старую запись.
4. Связать ложные обвинения с ограниченными и обратимыми сюжетными последствиями, где это логично.
5. Передавать trust, promises и последствия действий в AlternateEndings как дополнительные критерии концовок.
6. Добавлять эти последствия по одному вертикальному срезу с тестами миграции и сохранения.

## Социальная память NPC: передача сведений о детективе (2026-11-13)

- `NPCMemoryService` обновлён до версии 5. У каждого NPC в рамках дела теперь есть отдельный массив `rumors`; сохранения v4 лениво мигрируют с пустым списком, без изменения старых claims и promises.
- Добавлен `shareExperience(fromNpcId, toNpcId, report, sourceEvent)`. Он не позволяет создать слух без реально записанного в истории источника ответа диалога, запрещает пересылку самому себе и повторную передачу одной записи тому же адресату.
- На первом вертикальном срезе поддержан тип `detective_behavior`. Полученная запись хранит автора сообщения, исходный диалог/узел/ответ, тон, время и статус `unverified`.
- Слухи хранятся отдельно от свидетельских claims. Они не участвуют в автоматическом сравнении показаний и не могут сами по себе создавать противоречие или считаться доказательством.
- DialogueEngine обрабатывает data-driven `report.recipients` у выбранного ответа. Добавлено условие `heard_rumor:rumorId` для ветвления диалогов.
- В деле №2 агрессивная реплика детектива Томасу может быть им передана Джо. При следующем разговоре с барменом появляется отдельная реакция; до передачи слуха реплика недоступна.
- NPCManager отдаёт слухи карточкам контактов; UI показывает последние сведения с указанием источника и пометкой «непроверено».
- Добавлены тесты: источник должен действительно иметь выбранный ответ в истории; слух изолирован от других NPC; дубликат не создаётся; запись переживает сохранение/загрузку; миграция v4; слух не попадает в claims/contradictions; реакция Джо закрыта до получения информации.
- Ручной браузерный прогон и визуальная проверка карточек NPC пока не выполнены.

### Ограничения и следующие шаги

1. Передача сведений пока задаётся сценарными связями `report.recipients`; полноценные расписанные социальные контакты и автономные разговоры NPC остаются отдельным этапом.
2. Следующий этап — расширить социальную сеть: передача слухов по нескольким обоснованным связям, взаимная защита NPC и обновление показаний после получения новых сведений.
3. Затем добавить временную модель контактов, чтобы персонажи могли узнавать новости только после встреч, звонков или сообщений.
4. Не смешивать слух, свидетельство и доказательство: это три разных уровня достоверности.
## Достоверность слухов и независимые свидетели (2026-11-13)

- `NPCMemoryService` обновлён до версии 6; старые записи v5 получают безопасные значения по умолчанию для доверия к источнику, уверенности и журналов подтверждений/оспариваний.
- Добавлено отдельное доверие между NPC (`setRelationshipTrust` / `getRelationshipTrust`), не смешанное с доверием NPC к детективу.
- При передаче слуха сохраняются доверие получателя к отправителю и начальная оценка уверенности. Для отчёта Томаса Джо задано доверие 80/100; слух остаётся непроверенным, но не считается одинаково достоверным для всех персонажей.
- Слух можно подтвердить или оспорить только claim другого NPC, явно помеченным `directObservation` и связанным с конкретным слухом. Пересказ чужих слов не считается независимым подтверждением.
- Подтверждение/оспаривание сохраняет свидетеля, claim и время; итоговые статусы: `unverified`, `corroborated`, `disputed`. История и уверенность переживают сохранение/загрузку.
- `DialogueEngine` принимает прежний формат `recipients: ["npc"]` и расширенный `recipients: [{ npcId, recipientTrust }]`.
- Карточки NPC показывают фактический статус слуха вместо постоянной надписи «непроверено».
- В текущем сценарии Томас → Джо нет искусственно добавленного второго очевидца: без отдельного прямого показания слух честно остаётся непроверенным. Механика независимой проверки готова для дальнейших сюжетных сцен.
- Добавлены тесты доверия к источнику, проверки независимости, подтверждения, оспаривания, сохранения и миграции v5 → v6.
## Версионирование свидетельских показаний (2026-11-13)

- `NPCMemoryService` обновлён до версии 7. Первое показание получает версию 1; уточнение создаёт новую запись и не перезаписывает исходную.
- Новая запись должна ссылаться на активный claim того же NPC и той же темы через `revisesClaimId`. Неверный источник, повторная ревизия устаревшей версии или смена темы отклоняются.
- Предыдущая версия получает статус `superseded`, ссылку на заменившую запись и время изменения. Новая версия хранит `revisionOf`, `revisionReason` и номер версии.
- Устаревшие версии остаются в архиве и истории, но исключаются из поиска противоречий и недоступны для нового предъявления. Если ревизия затрагивает уже подготовленное предъявление, оно сбрасывается.
- В деле №2 Томас может уточнить показания после изучения фотографии: он подтверждает, что видел Кейна возле столика, но больше не утверждает, что лично видел попадание порошка в стакан.
- Журнал показаний визуально различает актуальные и предыдущие версии; старые записи нельзя выбрать для нового сопоставления.
- Добавлены тесты цепочки версий, миграции v6 → v7, сохранения истории, отклонения некорректной ревизии и реального диалогового сценария.
## Социальные последствия в концовках (2026-11-13)

- `NPCMemoryService.getCaseSocialSummary()` формирует read-only сводку доверия, обещаний, слухов, актуальных и заменённых показаний для каждого NPC дела.
- `AlternateEndings.determineEnding()` принимает социальный контекст отдельно от улик. Юридический результат дела не подменяется отношениями: социальные последствия добавляются как персональный эпилог.
- В концовки дела №2 добавлены авторские последствия обещания Томасу: семья защищена при выполненном обещании; при частичном исходе или провале обещание нарушено; низкое доверие отдельно отражается в эпилоге.
- EventController передаёт социальную память в расчёт концовки после разрешения обещаний. Повторное начисление не меняет исход дела.
- Добавлены тесты сводки и эпилогов для выполненного/нарушенного обещания.
## Последствия ложных обвинений (2026-11-13)

- `NPCMemoryService` обновлён до версии 8; у каждого NPC есть журнал обвинений со статусами `pending`, `false`, `retracted`, `substantiated`, основанием, временем и причиной разрешения.
- Обвинение записывается только из выбранного игроком ответа. Позднее оно может быть подтверждено, отозвано или признано ложным; запись не удаляется после извинения.
- Ложное обвинение снижает доверие обвинённого NPC на 10 и повышает давление на 8; признание ошибки не обнуляет последствия.
- В диалоге Томаса добавлен отдельный прямой путь обвинения в соучастии. Если детектив позже признаёт ошибку, Томас рассказывает Джо и о ложном обвинении, и об извинении.
- Карточки NPC показывают обвинения и их исход; сводка для концовок учитывает ложные и не снятые обвинения.
- В концовки дела №2 добавлены последствия для отношений с Томасом. Юридический исход дела не меняется, но социальный эпилог учитывает действия детектива.
- Добавлены тесты журнала обвинений, штрафов доверия/давления, распространения сведений, сохранения и социальных эпилогов.

1. Расширить социальные графы остальных дел только сюжетно подтверждёнными связями; не создавать случайные знакомства.
2. Добавить персональные причины молчания/передачи сведений и условия, при которых NPC решается нарушить защитное обещание.
3. Связать изменение доверия между NPC с поступками игрока и сюжетными открытиями; не смешивать слухи с уликами и показаниями.
4. Добавить видимый журнал городских контактов: кто, когда, кому и по какому каналу передал конкретный слух.
5. После этого обновлять показания при получении новых сведений, только если у NPC есть доказуемый путь их получения.

## Социальная сеть NPC — проверенный вертикальный срез (2026-11-13)

Реализованы направленные связи и отложенная передача слухов для дела №2. Слухи проходят только по разрешённым рёбрам; каналы встречи, звонка и сообщения проверяют доступность; исходный источник и полный маршрут сохраняются. Защитные отношения могут остановить передачу, а отказ остаётся в журнале. Очередь сохраняется между сессиями.

**Подтверждённый CI:** 98 JS-файлов, 87/87 тестов, 0 ошибок. Следующий этап — журнал контактов, расширение графов остальных дел и контекстные реакции NPC на защиту близких.

## Хроника социальных контактов — следующий вертикальный срез

Добавлен сохраняемый журнал социальной сети. Он фиксирует не только факт доставки, но и запланированные контакты, задержки, истёкшие сообщения и решения скрыть информацию. Каждая запись атрибутирована и привязана ко времени игрового мира; причина защиты близкого человека сохраняется без раскрытия самого секрета. UI показывает хронику отдельно от карточек NPC. Старые сохранения мигрируют автоматически.

Следующий этап: data-driven личные мотивы и причины молчания/предательства; затем — правила, при которых NPC раскрывает социальное событие детективу, чтобы хроника не превращалась в необоснованное всеведение игрока.

## Хроника социальных контактов — завершено

Ветка теперь содержит сохраняемый журнал социальных событий с игровой временной меткой, атрибуцией, каналом, маршрутом и причинами задержки/сокрытия. UI показывает отдельную хронику контактов в панели NPC. Содержимое скрытого сообщения не раскрывается, журнал сообщает только о защищаемом человеке и причине сокрытия.

**CI:** 98 JavaScript-файлов, 91/91 тест, 0 ошибок. Следующий этап: индивидуальные мотивы NPC, пороги лояльности и data-driven условия молчания/предательства. Затем добавить раскрытие отдельных социальных событий детективу через диалоги, документы и наблюдения — без автоматического всеведения.

## Индивидуальные мотивы и лояльность NPC — вертикальный срез (2026-11-13)

- Добавлен `NPCMotivationService`: профили мотивов и лояльности задаются данными дела и не показываются игроку напрямую.
- Вес мотивов определяет сопротивление давлению. Эффективная лояльность рассчитывается из базовой силы связи, текущего давления на NPC и взвешенной устойчивости его мотивов.
- Социальная сеть учитывает решение отправителя: при сохранённой лояльности он скрывает сведения о защищаемом человеке; если давление ломает порог, передача разрешается и фиксируется событие `betrayal`.
- Прямая передача сведений самому человеку, о котором идёт речь, не считается предательством.
- В деле №2 заданы разные профили Джо, Томаса, Евы, Анны, Лоры, Кейна, фармацевта и сержанта. Джо может защищать Томаса, но после сильного давления способен нарушить эту связь; Ева гораздо устойчивее защищает Анну.
- `DialogueEngine` поддерживает авторские условия `motive:<id>`, `loyalty_at_least:<npcId>:<score>` и `loyalty_below:<npcId>:<score>`. Это позволяет писать разные ветки диалогов без раскрытия скрытых профилей в UI.
- Мотивы и базовая лояльность восстанавливаются из данных дела; текущее давление уже сохраняется в `NPCMemoryService`, отдельный файл сохранения не нужен.
- Хроника социальных событий различает защиту и нарушение лояльности, не выводя игроку числовые скрытые параметры.

**CI:** 99 JavaScript-файлов, 95/95 тестов, 0 ошибок. [Успешный push](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43438761151).

Следующий этап: ограничить видимость хроники только событиями, которые детектив действительно узнал, и подключить раскрытие через разговоры, наблюдения и найденные документы. После этого расширять социальные мотивы на другие дела.

## Ограничение знания детектива — социальная хроника без всеведения (2026-11-13)

- `NPCSocialNetwork` обновлён до v3. Полная `eventLog` остаётся внутренней историей мира; отдельные `knownEventIds` и `discoveryLog` сохраняют только события, о которых детектив действительно узнал.
- `NPCManager.getSocialEventLog` и UI теперь читают только `getKnownEventLog`. Старые сохранения мигрируют с пустым списком известных событий.
- `revealEventsForReport` принимает только подтверждённые источники: `dialogue`, `observation`, `document` или `evidence`. Можно раскрывать только конкретный отчёт, типы событий и участников.
- `DialogueEngine` выполняет `answer.revealSocialEvents` только после выбора соответствующего ответа. Источник раскрытия записывается в журнал.
- В деле №2 Джо подтверждает детективу, что Томас рассказал ему о разговоре. Если давление сломало лояльность Джо и сведения дошли до Лоры, журналистка может подтвердить это в отдельной ветке. До такого разговора хроника не показывает ни передачу, ни предательство.
- Карточки NPC больше не раскрывают скрытые связи и слухи, известные только самим персонажам.
- При очистке старых событий удаляются устаревшие ссылки в списке известных событий и журнале раскрытий.

**CI:** 99 JavaScript-файлов, 97/97 тестов, 0 ошибок. [Успешный push](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43439896990).

Следующий этап: аналогично ограничить видимость связей и личных мотивов, добавив их в досье только после подтверждения; затем распространить мотивационные профили и правила раскрытия на остальные дела.

## Живые отношения NPC и автономные действия (2026-11-13)

- Добавлен `NPCRelationshipService` (`assets/js/npc/npcRelationshipService.js`): единая data-driven модель связей, автономных взаимодействий, текущей динамики и постепенного раскрытия отношений детективу.
- Формат дела: `npcRelationships.bonds` задаёт пару NPC, тип/подпись связи, начальное доверие и взаимность; `autonomousInteractions` описывает расписание, канал контакта, условия по доверию/давлению, изменения доверия и авторское описание события.
- Поддерживаются автономные действия `support`, `conflict`, `reconcile` и `avoidance`. Правила проверяют доступность NPC; личные встречи требуют совпадения локаций, звонки — доступности обоих участников, сообщения могут идти асинхронно. Неудачные контакты откладываются с ограниченным числом повторов.
- Автономная симуляция вызывается на `time:changed`; расписания, число взаимодействий, время следующей попытки и открытия связей сохраняются в `npcRelationshipData`. Направленное доверие хранится в `NPCMemoryService.relationshipTrusts`.
- Социальные последствия подключены к существующей сети слухов: успешная передача сведений укрепляет контакт, защита другого NPC усиливает соответствующую связь, предательство снижает доверие между предателем и защищаемым человеком. Автономные события записываются в приватную социальную хронику.
- `DialogueEngine` раскрывает `node.revealRelationships` и `answer.revealRelationships` только после того, как игрок действительно увидел соответствующий диалоговый узел/ответ. Добавлено условие `relationship_known:<id>`.
- Досье NPC показывает только подтверждённые связи и их текущее состояние. `NPCManager` больше не отдаёт UI внутреннюю карту `relationshipTrusts` и слухи, которые известны только самим NPC.
- Дело №1 получило связи Фрэнка, Мэри, Джо и Элиаса, а также поддержку, конфликт и примирение; связь Фрэнка и Мэри раскрывается после его признания «она как дочь мне».
- Дело №2 получило отношения Джо/Томаса, Анны/Евы и Джо/Лоры; добавлены автономные проверки, конфликт Томаса с Джо, примирение, звонки сестёр и сообщения Лоры. Сестринская связь открывается в диалоге Евы.
- `case-000-template.js` документирует единый формат для новых дел. Текущая архитектура не привязана к делу №2.
- Добавлены тесты автономного расписания, задержек из-за доступности, поддержки, конфликта, примирения, раскрытия связей, приватности досье, влияния передачи слухов и предательства.

**Последний подтверждённый CI:** 100 JavaScript-файлов, 105/105 тестов, 0 ошибок. [Успешный push](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43443065373) · [Успешный PR CI](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43443075122).

Следующий этап: добавить автономные профили и связи остальным делам, расширить способы подтверждения через наблюдение/улики/документы, затем проверить временные сценарии в браузере и убедиться, что длинные ожидания не создают резких пачек событий.


## Долгосрочная память и возвращающиеся NPC (2026-11-13)

- NPCMemoryService повышен до v9. Добавлен глобальный people[npcId] рядом с прежней памятью cases[caseId][npcId]: доверие к детективу, знакомство, число важных изменений, последнее дело/встреча и до 60 приоритетных воспоминаний.
- Долгосрочная память сохраняется внутри npcMemoryData; отдельное хранилище не требуется. При первой встрече NPC в новом деле локальное доверие инициализируется из долговременного профиля. Для старых сохранений без people профиль наследует доверие NPC из активного дела.
- Угрозы, агрессия и поддержка оставляют устойчивое впечатление. Ложное обвинение, отозванное обвинение, выполненное или нарушенное обещание фиксируются как отдельные воспоминания и меняют долговременное доверие.
- Добавлены API getLongTermProfile, getLongTermMemories, hasLongTermMemoryTag. Скрытые воспоминания не передаются в досье NPC.
- DialogueEngine поддерживает условия long_term_memory:<tag>, long_term_trust_at_least:N, long_term_trust_below:N, long_term_disposition:<state> и familiarity_at_least:N.
- Дело №1: Джо запоминает угрозы или искреннюю благодарность детектива. Дело №2: повторная встреча предлагает разные варианты приветствия; накопившееся недоверие открывает отдельную осторожную ветку.
- Валидатор проверяет формат тегов, важность и длину описания воспоминаний, наличие источника каждого используемого тега, допустимые состояния долговременного отношения и схему NPC-связей.
- Добавлена инструкция по авторингу docs/NPC_LONG_TERM_MEMORY.md.
- Тесты проверяют миграцию v8, сохранение между делами, долговременные последствия угроз/обвинений/обещаний, ограничение памяти, условия диалогов и реакции возвращающегося Джо.

**Подтверждённый CI на коммите 67accb8:** 100 JS-файлов, 112/112 тестов, валидация данных (2 дела, 14 локаций, 13 NPC, 61 объект, 14 диалогов), 0 ошибок. [Успешный push](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43445978221) · [Успешный PR CI](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43445986918).

Следующий этап: добавить долгосрочные воспоминания и ветки реакций другим повторяющимся NPC; затем сохранить долговременные изменения отношений между самими NPC, не смешивая их с локальными фактами расследования. После этого провести ручной игровой прогон перехода из дела №1 в дело №2.


## Долговременные отношения между NPC (2026-11-13)

- NPCRelationshipService повышен до v2; добавлен глобальный worldTrusts, сохраняющий направленное доверие NPC друг к другу между делами.
- При старте нового дела глобальный trust восстанавливается в case-local NPCMemoryService.relationshipTrusts; глобальное значение имеет приоритет над новым стартовым trust из данных дела.
- Автономные взаимодействия и последствия социальной сети (поддержка, конфликт, примирение, защита, предательство) обновляют глобальный и текущий case-local слой.
- Расписания, счётчики и факт раскрытия отношений остаются в cases[caseId]. Скрытые связи не раскрываются детективу при переходе между делами.
- Сброс одного дела не удаляет worldTrusts. Сохранения v1 без worldTrusts инициализируются из доверия активного дела.
- Инструкция: docs/NPC_LONG_TERM_MEMORY.md.


## Повторяющаяся связь между делами (2026-11-13)

- В case-001 и case-002 добавлена одна и та же связь bartender-sergeant с устойчивым ID. Джо может позвонить сержанту Миллсу в первом деле; во втором деле их доверие наследуется из worldTrusts, а не из стартового значения.
- Проверка на последнем HEAD: 100 JavaScript-файлов, 113/113 тестов, игровой валидатор — 2 дела / 14 локаций / 13 NPC / 61 объект / 14 диалогов. [Push](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43446773933) · [PR](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43446780426).
- Следующий этап: расширить авторские реакции на долговременную память другим повторяющимся персонажам, затем провести ручной переход между делами в браузере.


## Личные цели NPC и автономные сюжетные реакции (2026-11-13)

- NPCRelationshipService повышен до v3; добавлен глобальный worldGoals рядом с worldTrusts. Цели хранят владельца, описание, приоритет, целевой прогресс, статус и историю изменений.
- Автономные взаимодействия теперь могут продвигать личные цели, в том числе цели другого участника события через goalNpcId. Прогресс сохраняется между расследованиями и в сохранениях.
- Добавлены условия для автономных действий: requiresGoalId, requiresGoalNpcId, requiresGoalStatus, requiresGoalProgressAtLeast и requiresGoalProgressBelow.
- DialogueEngine поддерживает npc_goal_completed:<id> и npc_goal_progress_at_least:<id>:N; Джо в деле №2 может признать поддержку Лоры и Элиаса, если его межделовая цель действительно достигнута.
- Авторские цели добавлены Фрэнку, Джо, Еве и Лоре. Лора самостоятельно требует эксклюзив спустя 8 игровых часов; её конфликт с Джо меняет доверие и продвигает её цель.
- Валидатор проверяет цели, владельцев, цели автономных правил, prerequisites и ссылки из диалогов.
- CI на HEAD a404677: 100 JS, 116/116 тестов, validator: 2 cases / 14 locations / 13 NPCs / 61 objects / 14 dialogues. [Push](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43449199159) · [PR](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43449211944).

Следующий этап: добавить цели другим повторяющимся NPC, а затем связать их с доказуемыми сюжетными последствиями (доступность, сообщения, изменения показаний) без автоматического раскрытия игроку. Нужен ручной прогон времени в игре: проверить, что события происходят только после нужного количества минут, не повторяются после загрузки и не запускаются при недоступных NPC.


- Добавлена ответная ветка Лоры: после завершения publish_exclusive она сообщает детективу, что уже написала Джо и потребовала комментарий до дедлайна. Ветка проверяется через npc_goal_completed и не доступна до автономного действия.
- Последний CI на кодовом коммите 3e813be: 100 JS, 118/118 тестов, 0 ошибок; валидатор: 2 дела / 14 локаций / 13 NPC / 61 объект / 14 диалогов. [Push](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43449843052) · [PR](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43449855592).


- Одноразовые сюжетные вехи Джо/Элиаса и Лоры/Джо ограничены maxOccurrences: 1. Это не позволяет повторным звонкам случайно завершить цель и открыть реплику, ссылающуюся на событие, которого не было.
- Последний подтверждённый CI на HEAD 88f366a: 100 JS, 118/118 тестов, валидатор: 2 дела / 14 локаций / 13 NPC / 61 объект / 14 диалогов. [Push](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43450190072) · [PR](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43450197252).

## Готовность свидетелей и динамические показания (2026-11-13)

- NPCMemoryService v10: отдельная готовность сотрудничать, история изменений, факторы текущего доверия/давления и долговременного отношения; индивидуальная устойчивость к давлению и пороги состояний.
- Явные cooperationDelta у ответов, разные последствия выполнения/нарушения обещаний и исходов обвинений. Legacy promises мигрируют к новым значениям.
- NPCRelationshipService применяет fromCooperationDelta / toCooperationDelta только после выполненного автономного взаимодействия. Поддержка Джо и Евы влияет на готовность их близких говорить.
- DialogueEngine получил условия готовности и активных показаний. Недоступные сюжетные ответы могут скрываться через hiddenWhenUnavailable.
- Томас может сузить прежние показания после давления; исходная версия сохраняется в истории, новая становится активной. Никакая улика или озарение не выдаётся автоматически.
- Досье показывает статус готовности к сотрудничеству, но не раскрывает внутренний числовой балл или скрытые изменения.
- CI на HEAD a46911b: 100 JS, 124/124 теста, validator: 2 дела / 14 локаций / 13 NPC / 61 объект / 14 диалогов. [Push](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43454601640) · [PR](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43454611294).

Следующий этап: распространить готовность и пересмотр показаний на других ключевых свидетелей только там, где есть авторское сюжетное основание; связать изменения с реальными обещаниями, угрозами и подтверждённой защитой. Провести ручной прогон: угроза после официальных показаний Томаса → повторный разговор → новая версия; отдельно проверить влияние поддержки Джо и сохранение/загрузку до и после события.

## Альтернативные реконструкции и сопоставление источников (2026-11-19)

- Альтернативные версии гипотез создаются и просматриваются непосредственно на доске; каждая сохраняет собственные источники и историю.
- Для активных альтернатив добавлено попарное сопоставление: общие улики/показания, уникальные источники каждой версии, различающиеся оценки одного источника и допущения, требующие проверки.
- Общий источник явно не считается независимым подтверждением; различие оценок игрока не объявляется установленным противоречием.
- Сопоставление не ранжирует версии и не выбирает истинную; архивные версии исключаются из текущего сравнения, история сохранена.
- Добавлены проверки логики, сохранения/загрузки и отображения на доске. Требуется ручной визуальный прогон с длинными названиями и большим количеством альтернатив на мобильной ширине.


## Временные окна хронологии (2026-11-19)

- Факты хронологии могут указывать `uncertaintyMinutes` (целое число от 0 до 720); значение не выводится автоматически из слова «примерно».
- Для записанного времени без заданной погрешности используется точечная отметка; для приблизительного времени окно строится только при явно указанной погрешности.
- Сравнение возвращает `first_before_second`, `first_after_second`, `overlap_possible` или `unknown`; это описание совместимости временных окон, а не вердикт о виновности или причинности.
- Если окно выходит за границы суток либо погрешность не указана, система не делает вывод о порядке. Точные `minutesApart` доступны только для двух точных записанных отметок без погрешности.
- Добавлены регрессионные тесты для непересекающихся и пересекающихся окон, неизвестной точности и границ суток.

## Погрешность алиби и совместимость маршрутов (2026-11-19)

- Записи алиби могут хранить явную `uncertaintyMinutes` (0–720); старые сохранения восстанавливаются с `null` и не получают выдуманную погрешность.
- Новая проверка сопоставляет интервалы алиби с кратчайшим известным сценарием маршрута и вычисляет минимально/максимально доступное время с учётом явно заданной погрешности.
- Результаты: `plausible` (известный путь укладывается даже в консервативное окно), `uncertain` (диапазон пересекает оценку), `route_time_tight` (даже благоприятное окно короче известного пути) и `insufficient_data` (нет маршрута или точности времени).
- Даже `route_time_tight` не является доказательством невозможности: неописанный альтернативный маршрут не исключён. Неизвестные переходы не трактуются как запрет.
- UI позволяет вводить погрешность и показывает категории результата; добавлены тесты границ, маршрута, отсутствующих данных и сохранения.

## Обнаруживаемые альтернативные маршруты алиби (2026-11-19)

- Сценарные рёбра маршрута могут иметь `requiresEvidence` — идентификатор улики, необходимой для открытия прохода.
- Проверка алиби принимает только фактически обнаруженные ID улик; неизвестный или ещё не найденный проход не влияет на кратчайший известный маршрут.
- После обнаружения улики реконструкция пересчитывается: новый путь может перевести вывод из `route_time_tight` в `plausible` или другой статус.
- Добавлены регрессионные проверки: закрытый до находки короткий путь не учитывается, после обнаружения улики учитывается; неизвестный ID не открывает путь.
- Конкретные скрытые переходы для дела №2 не добавляются без подтверждённой нарративной улики и сцены, чтобы не выдумывать географию расследования.

## История версий гипотез с состоянием на каждом шаге (2026-11-19)

- Добавлен `getHypothesisHistory(id)`: журнал действий восстанавливает формулировку и набор связанных источников после каждого изменения.
- В истории видны создание версии, добавление/открепление источника, пересмотр формулировки, создание альтернативной группы и отклонение версии.
- UI показывает снимок состава гипотезы на каждом шаге, тип источника и оценку детектива; это позволяет понять, почему версия менялась.
- Не добавляются фиктивные временные метки: текущий журнал гарантирует только порядок действий, не реальное игровое время.
- Старые сохранения используют уже существующий action log; добавлены тесты реконструкции состояния и сохранения/загрузки.

## Распространение отозванного обвинения (2026-11-19)

- Добавлен `publishAccusationRetraction`: NPC может передать социальным контактам факт отзыва обвинения только после того, как статус конкретной записи стал `retracted` и NPC действительно посетил узел диалога, где отзыв был оформлен.
- `DialogueEngine` запускает распространение только после успешного разрешения обвинения с исходом `retracted`; обычная приватная гипотеза не становится слухом.
- Социальный отчёт имеет отдельный ID и сохраняет автора, исходный диалог/узел и обычную цепочку передач. Первоначальная запись обвинения не удаляется и не переписывается.
- Повторная публикация блокируется. Добавлены тесты на неподтверждённый отзыв, не посещённый узел, задержанную доставку и сохранение происхождения.

## Раздельная репутация сообществ — перенос на актуальную main (2026-11-20)

- Повторно реализована на актуальной основе `main`, чтобы исключить конфликт с объединёнными изменениями PR #122.
- `ReputationSystem` хранит независимые значения полиции, прессы, жителей, свидетелей и преступного мира (0–100), не смешивая их с глобальным званием и отношениями с отдельными NPC.
- Добавлены уровни отношения, ограничение диапазона, журнал изменений и защита от повторного применения одного сюжетного события.
- Репутация и ключи событий сериализуются; старые сохранения получают нейтральные значения.
- Добавлен отдельный `tests/reputation.test.mjs`: независимость сообществ, дубли событий, границы, round-trip и миграция старого сохранения.
- Автоматическое начисление последствий за конкретные сюжетные события не подключено: оно требует отдельной карты событий и подтверждённых правил влияния.

## Отображение репутации сообществ в статистике детектива (2026-11-20)

- Экран статистики получает текущий `ReputationSystem` через `NavigationController` и показывает пять независимых шкал: полиция, пресса, жители, свидетели и преступный мир.
- Для каждой группы отображаются числовое значение, словесный статус и доступная шкала прогресса; значения ограничиваются диапазоном 0–100 на уровне UI.
- Панель адаптируется к узким экранам и не ломает старые сценарии, если объект репутации отсутствует.
- Добавлены тесты рендера всех пяти сообществ и обратной совместимости.

## Первое сюжетное последствие репутации сообществ (2026-11-20)

- Подключено к уже существующему событию `deduction:public_accusation`: если игрок публично обвиняет не того подозреваемого при достаточном наборе доказательств, жители теряют 8 пунктов доверия, свидетели — 10.
- Эффект не применяется к частным гипотезам, верному подозреваемому, неизвестному NPC, другому делу или обвинению без требуемых доказательств.
- Стабильный event ID `false-public-accusation:<caseId>:<suspectId>` не позволяет повторно списать репутацию; обновлённый `reputationData` попадает в обычное сохранение.
- Пресса и полиция не затрагиваются: текущая игровая логика не подтверждает, что они узнали об этой конкретной ошибке. Не назначаем последствия без события, которое их обосновывает.
- Интеграционный тест проверяет точные значения, отсутствие повторного списания и включение результата в сохранение.

## Репутационные последствия обещания о защите семьи свидетеля (2026-11-20)

- Подключено конкретное существующее обещание `thomas-family-protection` из диалога Томаса (`waiter`), которое считается выполненным только при получении озарения `thomas_family_protected`.
- При выполнении обещания: свидетели +5, жители +3. При нарушении к завершению дела: свидетели −8, жители −5.
- Эффект не применяется к посторонним NPC, другим обещаниям, неподходящему fulfillment или незавершённому статусу.
- Для каждого сообщества используется отдельный стабильный event ID; сериализованный `reputationData` обновляется при разрешении обещания.
- Добавлены тесты положительного и отрицательного исхода, фильтрации чужих обещаний и повторного уведомления.

## Фундамент расширяемости после версии 1.0 — схема сохранений (2026-11-20)

- Введён отдельный `schemaVersion` сохранения, независимый от пользовательской версии игры `CONFIG.version`.
- `SaveMigrationManager` выполняет последовательные миграции N → N+1 до инициализации игровых систем; миграции регистрируются отдельно и не должны удалять неизвестные поля.
- Старые сохранения без `schemaVersion` считаются схемой 0 и безопасно переходят на схему 1 без потери известных или сторонних данных.
- Каждый обычный/быстрый снимок получает текущий `schemaVersion`.
- Сохранения с более новой схемой или отсутствующей промежуточной миграцией не перезаписываются текущей версией игры; это предотвращает тихий downgrade.
- Добавлены тесты миграции legacy-сохранений, идемпотентности, последовательного добавления будущих миграций, отсутствующего шага и защиты более новых сохранений.
- Правило для будущих функций: новые подсистемы хранят данные в собственном ключе прогресса, имеют безопасные значения по умолчанию и отдельную миграцию при изменении формата; старые поля не переиспользуются с новым смыслом.


## Резервное копирование перед миграцией (2026-11-20, PR #128)

- Перед преобразованием сохранения старой схемы `App` создаёт снимок `save_migration_backup`, сохраняя исходную схему и полный объект прогресса.
- Если хранилище не принимает резервную копию, миграция не применяется; локальная запись и облачная синхронизация блокируются до восстановления возможности безопасной записи.
- Добавлен `SaveMigrationManager.restoreBackup(storage)`: он проверяет структуру backup, восстанавливает исходный прогресс через `StorageManager` и не удаляет резервную копию.
- Добавлены тесты неизменности исходных данных, отказа backup, восстановления и защиты от некорректной копии.
- `SyncManager` получает состояние блокировки от `App` и прекращает чтение/запись облачного прогресса, включая разрешение конфликтов, пока восстановление не завершено.
- Визуальное/ручное тестирование браузера и CI на итоговом HEAD ещё обязательны; PR не сливать до их подтверждения.


## Безопасное разрешение конфликта сохранений (2026-11-20, PR #128)

- При отличающихся локальном и облачном прогрессе обе полные версии сохраняются в одном конфликтном контейнере; наличие активного дела больше не является условием защиты.
- Нельзя автоматически выбирать «новейшую» копию по времени/ревизии: метаданные помогают сравнить версии, но не доказывают, что другая копия не содержит уникальный прогресс.
- В меню аккаунта показываются активное дело, число завершённых дел, время изменения и ревизия обеих копий.
- Конфликт снимается только после успешного сохранения выбранной версии; при ошибке локальной записи или облачной отправки обе копии остаются доступными.
- Сохраняется совместимость со старым форматом cloud_conflict_backup, где хранилась только облачная копия.
- Проверки включают локальный сейв без активного дела, неуспешную отправку, неуспешное восстановление и legacy-конфликт.


## Атомарная сборка снимка расследования (2026-11-20, PR #128)

- `SaveController.quickSave()` сначала сериализует все 16 игровых подсистем во временный объект и только после успешного завершения всех сериализаторов обновляет `progress` и вызывает запись в хранилище.
- Если сериализатор выбрасывает ошибку, частичный снимок не попадает в `progress`, а последняя корректная локальная копия не перезаписывается.
- Если запись в хранилище не удалась, ошибка возвращается вызывающему коду; защита миграций (`saveBlocked`) по-прежнему прекращает сохранение до вызова сериализаторов.
- Добавлены четыре теста на полноту снимка, атомарность при ошибке сериализации, блокировку во время миграции и отказ записи.
- На коммите `c431dae`: Quality checks — 487/487 и Visual smoke — PASS.


## Сквозное восстановление расследования (2026-11-20, PR #128)

- Добавлен round-trip тест полного активного дела: игровое время, текущая и открытые локации, посещённые места, инвентарь, улики, озарения, события дела, NPC-диалоги, заметки, фрагменты и доска гипотез.
- Проверяется, что восстановленные системы согласованы между собой: CaseManager повторно привязывает активное дело к LocationManager, NPC соответствуют сохранённому делу, связи гипотез остаются на месте.
- Добавлен тест изоляции: если в сохранении снимок case-001, а активным при загрузке указан case-002, прогресс и NPC первого дела не переносятся во второе.
- Проверка CI на коммите b066590: Quality checks — 489/489, 0 ошибок. Visual smoke для этого HEAD ожидает завершения.


## Защита закрытого расследования (2026-11-20, PR #128)

- Финальный ответ больше не принимается для дела со статусом `failed` или `solved`. Это блокирует устаревшие callbacks и повторную отправку вердикта после закрытия дела.
- Добавлены проверки идемпотентности завершения: повторное событие `case:solved` не начисляет повторно награды, репутацию, статистику, бонусы концовки или разблокировки.
- CI на коммите `d24b75a`: Quality checks — 491/491, 0 ошибок. Visual smoke ожидает завершения.


## Повторные прохождения и история результатов (2026-11-20, PR #128)

- Каждое новое прохождение получает отдельный `activeRunId`; идентификатор сохраняется вместе с прогрессом и трекером, а после завершения фиксируется в `completedRunIds` и `lastCompletedRunId`.
- История `casesHistory` теперь хранит отдельную запись на каждое успешное или неуспешное прохождение, включая `runId`, время, подсказки и попытки.
- Повторное событие завершения того же запуска игнорируется, в том числе если трекер уже сбросил `activeRunId`; добавлен регрессионный тест на поздний дубликат.
- `totalCasesSolved` и ранг считают уникальные раскрытые дела, поэтому повторное прохождение не позволяет фармить звания. `totalSolvedRuns` считает все успешные прохождения; процент раскрытия и среднее время рассчитываются по фактическим попыткам.
- Каждое повторное прохождение получает собственную концовку и запись истории. Постоянные награды, бонусная репутация и разблокировки выдаются только при первом раскрытии дела.
- Старые сохранения совместимы: отсутствующие поля дополняются безопасными значениями, а уже имеющийся список `solvedCases` синхронизируется с уникальной статистикой трекера.
- CI на коммите `7df2ada`: Quality checks — 494/494, 0 ошибок. Visual smoke для этого HEAD ещё выполняется.


## Архив расследований (2026-11-20, PR #128)

- Добавлен отдельный экран «Архив расследований» с общим количеством прохождений, раскрытых и проваленных попыток.
- Реализованы поиск по названию/номеру дела и фильтры по результату; каждая попытка отображается самостоятельной записью с датой, временем, подсказками и числом ответов.
- Панель подробностей показывает результат и сохранённую концовку, если она была записана. Старые записи без данных о концовке остаются корректно отображаемыми.
- Повторный запуск доступен непосредственно из карточки архива и использует существующий жизненный цикл дела; прежняя запись не изменяется.
- Архив обновляется после успешного и неуспешного завершения дела. Текст пользовательских данных экранируется перед выводом в HTML.
- Добавлены тесты сортировки истории, экранирования текста и сохранения концовок. Quality checks на коммите `f9372e7`: 496/496, 0 ошибок. Visual smoke для этого HEAD ещё выполняется.


## Коллекция концовок (2026-11-20, PR #128)

- В экран архива добавлен отдельный режим «Коллекция концовок»; история прохождений и кодекс переключаются без потери сохранённых данных.
- Коллекция строится по реестру `window.ENDINGS` и уникальным `endingId` из истории успешных прохождений. Повторное получение той же концовки не увеличивает число открытых записей.
- Неоткрытые развязки показываются как запечатанные записи без названий и текста — коллекция не раскрывает спойлеры заранее.
- Для старых сохранённых концовок, которых уже нет в текущем реестре, остаётся историческая запись из прохождения.
- Добавлен регрессионный тест: открытая концовка отображается, неизвестная не раскрывает заголовок или текст.
- Проверки CI для текущего HEAD ожидаются.


## Модульная система достижений (2026-11-20, PR #128)

- Переработан `AchievementSystem`: каталог достижений отделён от логики проверки, определения валидируются и могут регистрироваться из пакетов отдельных дел через `CASE_XXX.achievements`.
- Добавлены критерии по уникальным раскрытым делам, прохождению без подсказок, первой попытке ответа, полученным концовкам, количеству различных концовок и репутации.
- Для дел №1 и №2 зарегистрированы собственные секретные достижения за полную концовку и прохождение без подсказок. Секретные названия и условия скрыты в меню до разблокировки.
- Разблокировки хранят timestamp, ID дела и ID прохождения; дубли не начисляются. Старые ID из `localStorage` мигрируют в новую запись без потери уже открытых достижений.
- Достижения теперь входят в единый `progress.achievementData`, сохраняются через `SaveController` и попадают в тот же снимок, что и остальной прогресс, включая облачную синхронизацию.
- Убрана периодическая проверка через `setInterval`: условия оцениваются после финализации конкретного прохождения, чтобы не создавать фоновые таймеры и не проверять незавершённые попытки.
- Добавлены тесты регистрации/валидации, секретных case-pack определений, однократной выдачи, повторных прохождений, миграции старых ID и сохранения снимка.
- Сохранены ранее существовавшие достижения, которые пока имеют ручной триггер; их условия не подменяются недостоверными автоматическими проверками.
- CI для текущего коммита ожидается.


## Экран коллекции достижений (2026-11-20, PR #128)

- Добавлен отдельный экран «Архив достижений» с общим прогрессом, счётчиком и полосой заполнения.
- Реализованы фильтры: все, полученные, не полученные и секретные.
- Записи визуально разделены на карьерные и привязанные к конкретному делу; отображаются редкость и дата получения.
- Секретные достижения не раскрывают название и условие до получения.
- Экран адаптирован под узкие экраны, имеет явную кнопку возврата в главное меню и не зависит от модального окна настроек.
- Визуальный smoke-сценарий расширен снимками коллекции на desktop и mobile и проверкой горизонтального переполнения.
- Регрессионный тест проверяет прогресс, сокрытие секретов, фильтры и возврат в меню.
- На промежуточном коммите проверки прошли: 501/501 тест. После последнего изменения сценария визуальной проверки ожидается повторный CI.


## Автоматические игровые триггеры достижений (2026-11-20, PR #128)

- «Полуночник» теперь выдаётся только во время активного расследования при игровом времени с 00:00 до 04:59.
- «Мастер доски» выдаётся при фактическом заполнении всех слотов доски улик; событие содержит число заполненных и общее число слотов.
- Повторные события не дублируют награду; запись сразу попадает в единый снимок прогресса.
- Добавлена отписка от игровых событий через метод dispose() у AchievementSystem, чтобы жизненный цикл подписок был явным.
- Добавлены регрессионные тесты: вне дела награда не выдаётся, граница 05:00 проверяется, частично заполненная доска не засчитывается, полная доска засчитывается, после dispose обработчики не срабатывают.
- Остальные ручные достижения переводятся на реальные триггеры по одному, только после подтверждения корректных источников событий и критериев для обоих дел.


## Реальные критерии достижений: улики и игровое время (2026-11-20, PR #128)

- «Коллекционер улик» больше не является ручной наградой: для каждого расследования в его пакете данных перечислены все реальные объекты с признаком isEvidence.
- Достижение выдаётся только когда все объявленные улики действительно находятся в инвентаре. Для дела №1 проверяется 11 улик, для дела №2 — 14; списки сверены с объектными данными обоих дел.
- Проверка повторяется при восстановлении активного расследования, поэтому уже собранные до обновления улики не теряются и не требуют повторного сбора.
- «Быстрый детектив» использует игровое время, а не системные часы: прохождение должно занять строго меньше 30 игровых минут. Ровно 30 минут не подходит.
- Минута начала забега хранится в прогрессе, чтобы продолжение сохранения не сбрасывало таймер.
- Добавлены тесты на неполный/полный набор улик, восстановление сохранения, прохождение за 29 минут и граничное значение 30 минут.
- Новое расследование подключает список evidenceIds в своём пакете данных; глобальную систему достижений менять не нужно.


## Завершение диалогов и достижение «Душа компании» (2026-11-20, PR #128)

- Диалоговый движок сообщает о завершённом разговоре только после выбора финальной реплики; простой звонок, открытие диалога или досрочное завершение не засчитываются.
- «Душа компании» выдаётся после завершения диалога с каждым NPC, указанным в составе активного дела.
- Список участников берётся из данных дела (поле npcs), поэтому новое расследование подключает критерий без изменений глобальной системы.
- Учитываются уникальные NPC, повторный разговор с тем же персонажем не увеличивает прогресс.
- Прогресс бесед сохраняется в снимке прохождения и восстанавливается после загрузки.
- Добавлена проверка фактического события завершения диалога и тесты полного набора разговоров.


### Исправление очереди сюжетных окон (PR #128, 20 ноября)

- EventController теперь ставит новое модальное окно в очередь, если предыдущее ещё открыто или находится в Bootstrap hide-transition.
- Очередь обрабатывается на hidden.bs.modal, а не сразу после удаления CSS-класса show: Bootstrap удаляет класс в начале анимации, когда backdrop ещё блокирует ввод.
- Добавлены обработчики hide.bs.modal/hidden.bs.modal, очистка подписок при dispose и защита от отсутствующего DOM в тестовом окружении.
- Регрессионный тест воспроизводит запрос второго окна между hide.bs.modal и hidden.bs.modal и проверяет, что второе окно открывается только после полного закрытия первого.
- Качество: 509/509 тестов. Браузерная проверка реального маршрута остаётся обязательным подтверждением.


### Единая очередь вступлений локаций (PR #128, 20 ноября)

- LocationIntro больше не создаёт Bootstrap Modal напрямую и не удаляет backdrop вручную.
- Все вступления локаций публикуются через событие modal:show и проходят через общую очередь EventController.
- Это устраняет конкуренцию между вступлениями комнат, диалогами, осмотром улик и другими сюжетными окнами.
- Браузерный smoke теперь учитывает задержанное вступление после перехода и закрывает появившиеся сюжетные окна штатными кнопками, прежде чем проверять предметы комнаты.
- Quality checks: 509/509. Повторная браузерная проверка запущена; результат фиксируется отдельно.

## Гигиена репозитория и подготовка к релизу 1.0 (2026-11-20)

Подробный аудит и чек-лист: [REPOSITORY_HYGIENE.md](./REPOSITORY_HYGIENE.md).

- [x] Проверена структура репозитория: 230 отслеживаемых файлов на ветке подготовки релиза.
- [x] Добавлен корневой `.gitignore` для зависимостей, локальных секретов, логов, артефактов тестов и метаданных ОС.
- [x] Исправлен визуальный smoke-сценарий: вместо фиксированного числа закрытий он ожидает фактического завершения очереди модальных окон и сообщает состояние DOM при тайм-ауте.
- [x] Подтвердить Visual smoke зелёным CI на коммите `cf253a52e96e27458ef1304bd428d48e394b334a`; для новых изменений повторить проверку.
- [ ] Проверить 129 веток и удалить только подтверждённо слитые/сохранённые refs.
- [x] Проверить использование всех 26 графических ресурсов, включая динамически загружаемую фотографию из инвентаря.
- [ ] Выполнить чистую установку зависимостей, сборку и полный набор тестов.

Правило релиза: `main` не переписывается; открытая работа и закрытые, но не слитые PR сохраняются до отдельного решения.

## Обновление аудита репозитория (2026-11-20)

- [x] Visual smoke: PASS на коммите `b94d0498792ce2305ee7fc94ebfed43a926eb516`.
- [x] Quality checks: PASS на том же коммите, 509/509 тестов.
- [x] Инвентаризация: 232 отслеживаемых файла на актуальной ветке; 172 файла в `assets/`, включая 26 арт-ресурсов.
- [x] Проверены повторяющиеся базовые имена: одинаковые `evidence.js` в разных case-pack — ожидаемая изоляция контента; два `notes.js` выполняют разные роли.
- [x] Зафиксировано отсутствие `package-lock.json` как отдельная задача воспроизводимости установки.
- [ ] Завершить проверку ссылок на каждый арт-ресурс в JS/CSS/HTML и только после этого решать вопрос об удалении или оптимизации.
- [ ] Проверить все 129 refs и удалить только те ветки, чья работа точно достижима из `main`; ветки PR #61 и #123 сохранить до отдельного решения.
- [ ] Решить вопрос о lockfile и перейти на `npm ci` там, где устанавливаются зависимости.

Подробности и правила безопасной очистки находятся в [REPOSITORY_HYGIENE.md](./REPOSITORY_HYGIENE.md). Ни одна графика или ветка в этом этапе не удалялась.

### Результат проверки ссылок на графику (20.11.2026)

- [x] Подтверждены ссылки на 5 SVG-локаций, ресурсы доски/меню/эмблемы/городских фонов и все 9 портретов NPC.
- [x] `assets/art/evidence/bar-contact-print.webp` — использование подтверждено в `assets/js/ui/inventoryUI.js` внутри `_renderBarPhotoStudy()`; изображение показывается при изучении улики `bar_photo`. Ресурс оставить.
- [x] Подтверждено: в рамках этого прохода графические файлы не удалялись и не пережимались.
- [x] Проверен динамический путь изучения фотографии в интерфейсе инвентаря; ложный кандидат на удаление снят.



### Защита облачной синхронизации при ошибке локальной записи (20.11.2026)

- [x] Исправлен `SyncManager.saveEverywhere()`: облачная запись больше не запускается, если локальное сохранение вернуло ошибку.
- [x] Добавлена проверка, что после локальной записи снимок действительно читается обратно.
- [x] Добавлен регрессионный тест: при отказе локального хранилища облачных записей — 0.
- [x] Quality checks для `c2a66969b90f3003a7670bb1a31bc3ab6670c2d4`: 512/512 тестов PASS, включая тесты нового статического сервера.
- [ ] Дождаться Visual smoke для того же коммита.
- [x] Убрать сторонние npm-зависимости приложения: локальный сервер теперь использует встроенные модули Node.js, поэтому project lockfile не требуется. Playwright остаётся временным CI-инструментом с закреплённой версией.


### Упрощение локального запуска и устранение зависимости от lockfile (20.11.2026)

- [x] Добавлен `scripts/dev-server.mjs` без сторонних зависимостей.
- [x] `npm start` запускает сервер на порту 4173, `npm run dev` — на 3000.
- [x] README обновлён: `npm install` больше не нужен.
- [x] Сервер не отдаёт скрытые файлы, защищён от traversal и symlink escape, поддерживает GET/HEAD, MIME-типы и index.html.
- [x] Добавлены тесты сервера и безопасности путей.
- [x] Полный набор тестов: 512/512 PASS на коммите `c2a66969b90f3003a7670bb1a31bc3ab6670c2d4`.
- [ ] Подтвердить Visual smoke после этих изменений.


## Архитектура пакетов расследований — 20.11.2026

- [x] Добавлен per-case `npcDialogueOverrides`: NPCManager сначала проверяет override активного дела, затем обычные условия профиля NPC.
- [x] Диалог бармена для case-002 больше не объявлен в `case-001/npcs.js`; он задан в `case-002/index.js`.
- [x] Валидатор проверяет, что override принадлежит активному NPC и ссылается на существующий диалог именно этого NPC. Проверка «диалог привязан к NPC» выполняется после обхода всех case pack, чтобы учитывать case-owned overrides.
- [x] Добавлены тесты выбора диалога по активному делу и отсутствия утечки override в другое расследование.
- [x] Обновлён шаблон нового дела и добавлен `docs/CASE_PACK_AUTHORING.md` с правилами загрузки, глобальных ID и ownership.
- [x] Извлечь повторно используемые профили и базовые диалоги бармена/сержанта из `case-001` в `assets/data/shared/` без изменения ID персонажей, диалогов и сохранений.
- [ ] Проверить полные маршруты обоих дел в браузере до всех концовок; только затем разрешать создание case-003.


### Проверка case-owned NPC dialogue overrides (20.11.2026)

- [x] Исправлена привязка активной конфигурации дела в NPCManager: она хранится вместе с currentCaseId и восстанавливается при загрузке сохранения.
- [x] Quality checks: 514/514 тестов PASS, syntax и game-data validation PASS на `8e3a979b43c38fa159fce2c2a380f785e341c9d2`.
- [ ] Подтвердить Visual smoke на этом и итоговом документационном HEAD.


### Общие персонажи и базовые диалоги (20.11.2026)

- [x] Создан `assets/data/shared/npcs.js`; профили бармена и сержанта удалены из `case-001/npcs.js`.
- [x] Базовые диалоги `dialogue-bartender` и `dialogue-sergeant` перенесены в `assets/data/shared/dialogues/`; их прежние файлы удалены из папки первого дела.
- [x] `index.html` загружает shared-профили и shared-диалоги до любых case pack.
- [x] Регрессионные тесты проверяют порядок загрузки, отсутствие повторных объявлений и доступность общих персонажей в обоих расследованиях.
- [x] Quality checks после переноса shared dialogues: 515/515 тестов PASS, syntax и game-data validation PASS.
- [x] Visual smoke PASS на runtime HEAD `6b758bb177c330ee6ffaf70b2c85dff7aa00d48f`; после него были только документальные обновления.


### Изоляция разблокировок карты между расследованиями (20.11.2026)

- [x] Найдено: при запуске нового дела `LocationManager.unlockedLocations` сохранял разблокировки предыдущего расследования.
- [x] Добавлен отдельный lifecycle-метод `beginCase(caseData)`: сбрасывает посещения и только case-scoped разблокировки, сохраняя постоянные награды игрока и базовые городские локации.
- [x] `CaseManager.loadCase()` использует `beginCase()` для нового прохождения; восстановление сохранения продолжает использовать `setActiveCase()` и не теряет сохранённые разблокировки.
- [x] `unlockCaseLocation()` учитывает временные доступы по уликам, `unlockLocation()` фиксирует постоянные награды за концовки.
- [x] `locationData` сериализует оба набора; legacy-сохранения без информации о владельце разблокировок сохраняют все уже открытые места как постоянные, чтобы не отобрать старые награды.
- [x] Тест проверяет сохранение постоянного открытия вокзала, сброс case-only локации, восстановление обеих категорий и безопасное чтение старого формата.
- [x] Добавлен регрессионный тест: закрытая локация дела №1 не переносится в дело №2, стартовая локация нового дела открывается корректно.
- [x] Quality checks после разделения постоянных и case-scoped открытий: 516/516 тестов PASS, syntax (110 файлов) и game-data validation PASS.
- [x] Visual smoke PASS на runtime HEAD `1f667492b24028fbcfeabbe5d0c768324edb79f7`; последующие коммиты меняли только документацию.


### Проверка матрицы концовок двух расследований (20.11.2026)

- [x] Добавлен runtime-регрессионный тест для всех шести исходов: failed / partial / perfect в case-001 и case-002.
- [x] Case-001: признание Мэри без независимого раскрытия местонахождения Блэквуда не даёт идеальную концовку; порог 6 улик даёт частичную; обе обязательные улики дают идеальную.
- [x] Case-002: 4 улики дают частичную концовку; большое количество улик без признания не подменяет идеальную; признание Кейна даёт идеальную.
- [x] Проверена изоляция реестров концовок между case packs.
- [x] Quality checks: 517/517 тестов PASS; syntax 110 JS-файлов и game-data validation PASS.
- [ ] Полностью пройти оба дела в браузере по реальным игровым маршрутам до каждой концовки; текущие проверки подтверждают матрицу выбора концовок, но не заменяют ручной playthrough.
- [ ] Не создавать case-003 до закрытия полного браузерного playthrough двух существующих дел.


### Проверка достижимости доказательств дела №1 (20.11.2026)

- [x] Добавлен граф достижимости объектов сцены для case-001: стартовые объекты открытых локаций, осмотр, появление улик, обнаружение скрытых объектов и открытие контейнеров с ключом.
- [x] Подтверждены источники обязательных улик обвинения: `hidden_note` и `wire_fragment`.
- [x] Подтверждены оба независимых источника corroboration: дневник (`victim_knew_danger`) и фотография (`blackwood_affair`).
- [x] Проверен путь диалога Мэри к `blackwood_location_revealed`, необходимому для идеальной концовки.
- [x] Quality checks: 519/519 тестов PASS; syntax 110 JS-файлов и game-data validation PASS.
- [x] Visual smoke PASS на последнем runtime-коде `51709079cdc09d668cc322861e232b5038e3b3c8`; последующие коммиты меняли только тесты и документацию.
- [ ] Проверить этот маршрут вручную в браузере, включая получение ключа, открытие настенного сейфа и осмотр дневника.


### Валидация условий допросов дела №1 (20.11.2026)

- [x] Исправлено условие вопроса Фрэнку о личности женщины: `mary_suspicion` заменено на реально выдаваемое `red_scarf_detail`.
- [x] Добавлена регрессионная проверка: каждое условие `hasInsight` в диалогах Фрэнка и Мэри должно иметь источник среди улик или реплик дела №1; каждое `hasItem` должно ссылаться на существующий предмет.
- [x] Quality checks: 520/520 тестов PASS; syntax 110 JS-файлов и game-data validation PASS.
- [ ] Проверить диалог Фрэнка вручную в браузере и подтвердить, что вопрос открывается после получения красного шарфа.


### Графы диалогов дела №1 (20.11.2026)

- [x] Регрессионная проверка охватывает все 7 диалогов NPC, доступных в деле №1: Мэри, Фрэнк, доктор Харрис, Элиас, жена Блэквуда, бармен и сержант.
- [x] Проверяется достижимость каждого узла от стартового узла или явно объявленной точки входа; учитываются ответы и специальные реакции на улики/противоречия.
- [x] Проверяются существование стартовых узлов, точек входа и всех целей переходов.
- [x] Quality checks: 522/522 теста PASS; синтаксис 110 JS-файлов и проверка игровых данных PASS.
- [ ] Повторить полное прохождение всех семи разговоров в браузере с реальными условиями улик, отношений и сохранений.


### Графы диалогов дела №2 (20.11.2026)

- [x] Добавлен отдельный graph-regression тест для 14 диалогов дела №2: 12 уникальных NPC, case-specific бармен и общий сержант.
- [x] Проверяются существование стартовых узлов, entry points и целей всех ответов, включая специальные реакции на улики и противоречия.
- [x] Каждый узел должен иметь путь от старта, явной точки входа или специальной реакции.
- [x] Quality checks: 524/524 теста PASS; синтаксис 110 JS-файлов и проверка игровых данных PASS.
- [ ] Проверить в браузере все ветки диалогов дела №2 с реальными условиями улик, отношений и сохранений.


### Сохранение и восстановление активного допроса (20.11.2026)

- [x] `DialogueEngine.toJSON()` сохраняет ID диалога, NPC, текущего и опорного узла, отображаемый текст и последние 100 записей истории.
- [x] `restoreFromJSON()` восстанавливает узел без повторного запуска эффектов, повторной записи посещения NPC или продвижения игрового времени. Ответы восстанавливаются из доверенных игровых данных, а не из payload сохранения.
- [x] Сохранение включает `dialogueData` с привязкой к активному делу; смена дела и завершение/сброс звонка очищают снимок.
- [x] CallInterface восстанавливает интерфейс активного разговора без повторного звонка и списания игрового времени.
- [x] В историю сохраняются реплики детектива, ответы NPC, предъявление улик и подготовленные противоречия.
- [x] Case-specific dialogue override используется при звонке и проверяется при восстановлении, чтобы не загрузить диалог другого дела.
- [x] Quality checks: 531/531 тест PASS; syntax 110 JS-файлов; game-data validation PASS.
- [x] Visual smoke: PASS (run `44801778067`).
- [ ] Проверить вручную в браузере: сохранить разговор, перезагрузить страницу, продолжить с того же вопроса, завершить разговор и проверить очистку снимка.
- [ ] Проверить тот же сценарий для динамической реакции на предъявленную улику и для бармена case-002.


### Восстановление прерванного разговора (21.11.2026)

- [x] Исправлен `CallInterface.restoreActiveDialogue`: больше нет обращения к необъявленной переменной `dialogueId`.
- [x] При восстановлении используется сохранённый `snapshot.dialogueId`, а не общий `npc.dialogueId`; это сохраняет case-specific переопределения диалогов.
- [x] Добавлен регрессионный тест для бармена дела №2, у которого диалог расследования отличается от общего профиля NPC.
- [x] Quality checks: 532/532 теста PASS; синтаксис 110 JS-файлов и проверка игровых данных PASS.
- [ ] Visual smoke для последнего коммита ещё выполняется; ручная проверка продолжения разговора в браузере остаётся в списке приёмки.


### Проверка провала первого расследования и интеграция явного закрытия дела (21.11.2026)

- [x] Добавлена явная команда закрыть активное расследование без результата с подтверждением.
- [x] Провал сохраняется в истории прохождений, закрывает активный run один раз и применяет последствия обещаний/репутации.
- [x] Итоговый протокол провала отображается в текущем модальном окне без гонки Bootstrap hide/show.
- [x] Добавлена браузерная проверка отказа от расследования в отдельном изолированном контексте.
- [x] Quality checks и Desktop/Mobile Visual Smoke PASS на `98c1ec0f9f4fa5b05d82bc520e1e55a5432167cd`.
- [x] PR #150 слит в main: `d98fa596726d47cd6390d1ac117b3748f648a071`.
- [ ] Расширить браузерную матрицу case-002: отдельные failed и partial эпилоги; perfect-концовка через полное признание Кейна остаётся отдельным маршрутом приёмки.


### Приёмка признания Кейна — дело №2 (21.11.2026)

- [x] Quality checks и Desktop/Mobile Visual Smoke для провала и частичного раскрытия проходят; PR #151 слит в main: `03ca428a296e43e5ec5807ccb1a511b679fe9213`.
- [x] Проверка выбора идеальной концовки подтверждает, что требуется `full_confession_kane`.
- [x] Дополнена регрессионная проверка: insight выдаётся только узлом формального признания после прохождения цепочки мотив → решение → признание.
- [ ] Полный end-to-end браузерный маршрут признания через сбор реальных улик, разговор с Томасом и допрос Кейна, включая перезагрузку между этапами.


### Автосохранение активного диалога (22.11.2026)

- [x] Подтверждено тестами: `dialogue:state_changed` запускает quick-save, а `dialogue:ended` очищает `dialogueData` и сохраняет очищенное состояние.
- [x] Добавлена проверка, что события диалога не обходят блокировку сохранений при миграции/восстановлении.
- [ ] Полный браузерный сценарий допроса Кейна с перезагрузкой вкладки между реальными ответами остаётся NOT DONE.


### Браузерная проверка публичного выбора диалогов (22.11.2026)

- [x] PR #153 исправил `startCall(npcId, dialogueId)`: явный идентификатор теперь применяется до отложенного соединения.
- [x] Browser smoke для Мэри и журналиста использует публичный аргумент `dialogueId`, не меняя скрытое поле `currentDialogueId`.
- [x] После соединения браузерный тест проверяет фактически активный `dialogueEngine.currentDialogue.id`.
- [x] Quality checks и Visual Smoke на PR #154: PASS.
- [ ] Полный E2E-допрос Кейна и восстановление после перезагрузки остаются отдельной приёмкой.


### Регрессия сохранения допроса Кейна (22.11.2026)

- [x] Добавлен тест на round-trip снимка реального `dialogue-rival-full` для восьми ключевых узлов: confrontation, why, confession, murder_decision, final_decision, realization, formal_confession и end_rival.
- [x] После восстановления проверяются точный NPC/диалог/узел, авторские варианты ответов и история разговора.
- [x] Отдельно проверено, что восстановление узла `formal_confession` не повторяет выдачу `full_confession_kane`, не записывает повторное посещение NPC и не продвигает игровое время.
- [ ] Дождаться Quality checks; затем продолжить полный браузерный E2E-допрос с реальным сбором улик и перезагрузками между ответами.


### Сквозное восстановление прерванного диалога в браузере (22.11.2026)

- [x] PR #156 слит в main: публичный `startCall(npcId, dialogueId)` проверяется для Мэри и Лоры; Quality checks и Visual Smoke PASS.
- [x] Добавлен браузерный сценарий прерывания разговора с Лорой после ответа игрока, перезагрузки вкладки и проверки сохранённого узла `investigation`.
- [x] Visual Smoke выявил дефект жизненного цикла: восстановленный звонок открывался поверх главного меню и перекрывал кнопку «Продолжить».
- [x] Исправление в подготовке: восстановление звонка отложено до перехода в активное расследование; при запуске нового прохождения старый снимок звонка очищается.
- [ ] Повторно пройти Desktop/Mobile Visual Smoke и подтвердить, что главное меню доступно, а звонок открывается только после «Продолжить».
- [x] PR #159: Quality checks PASS (583/583); первый Visual Smoke выявил отдельную гонку — после сброса дела окно достижения перекрывало кнопку выбора расследования.
- [x] В Visual Smoke добавлено ожидание полного закрытия очереди модальных окон после сброса.
- [x] Добавлен тест `dialogue:ended`: активный снимок очищается до quick-save; повторное событие не восстанавливает данные; при `saveBlocked` запись не выполняется.
- [x] Повторное `dialogue:ended` без активного снимка больше не создаёт пустой повторный autosave; это снижает лишние записи при повторном закрытии звонка.
- [x] Повторный `endCall()` теперь идемпотентен: повторное закрытие после очистки звонка не отправляет дублирующий `call:ended` и не запускает повторную очистку.
- [ ] Повторный Desktop/Mobile Visual Smoke на последнем коммите должен подтвердить полный сценарий.
- [ ] Отдельно пройти полный допрос Кейна от подготовки независимых доказательств до формального признания, с перезагрузкой между реальными ответами.
- [ ] Проверить очистку сохранённого снимка после штатного завершения звонка и отсутствие повторного применения наград/последствий.

### Полировка репозитория и проверка авторских пометок (22.11.2026)

- [x] README переработан в единый входной документ проекта: бренд, игровые системы, быстрый запуск, CI, архитектура, принципы разработки и ссылки на документацию.
- [x] Проведена проверка пяти скриптов из `scripts/` на DeepSeek / Deep Seek / Deep-Seek: совпадений нет, полезные комментарии не затрагивались.
- [x] Подтверждено текущее дерево `main`: 252 отслеживаемых файла и 33 каталога.
- [ ] Проверить авторские пометки DeepSeek во всех исходниках приложения за пределами `scripts/`; текущая проверка не распространяется на весь каталог assets.
- [ ] Провести отдельный аудит веток и PR перед удалением устаревших веток.
- [x] PR #159 merged в main после PASS Quality checks и Desktop/Mobile Visual Smoke на точном head.
- [x] PR #161: Quality checks PASS и Desktop/Mobile Visual Smoke PASS на точном head `8ac31b07a1f2eaa0e41f4371e609dba63cfcd494`; diff содержит только README и три документа.
- [ ] Слить PR #161 и проверить итоговый `main`.
- [ ] Завершить полный браузерный допрос Кейна и проверку последствий после reload.
- Изменения документации перенесены в `chore/repository-polish-after-dialogue-merge`; PR #161 открыт, main пока не изменяется.


### Аудит веток Git (22.11.2026)

- [x] Проверены 164 ветки и 160 закрытых PR.
- [x] Выявлены 154 ветки, SHA которых точно совпадает с head SHA слитого PR — кандидаты на безопасное удаление.
- [x] Выявлены 7 веток с уникальными коммитами — сохранены, не удалять без интеграционной оценки.
- [x] Определены 3 служебные ветки: main и два cleanup потока.
- [ ] Удалить 154 подтверждённые ветки через GitHub UI после финальной проверки. Текущая интеграция не предоставляет DELETE branch.
- [ ] Оценить и интегрировать либо архивировать 7 уникальных веток; не удалять.


### Актуальная приёмка репозитория — 22.11.2026

- [x] PR #161 проверен: README и три документа; ссылки на изображения и документацию существуют, команды запуска совпадают с package.json.
- [x] Quality checks PASS и Desktop/Mobile Visual Smoke PASS на одном точном head: `8ac31b07a1f2eaa0e41f4371e609dba63cfcd494`.
- [x] Аудит 164 веток завершён: 154 точных совпадения с head SHA слитых PR — кандидаты на удаление; 7 уникальных веток сохранены; 3 служебные ветки сохранены.
- [ ] Слить PR #161 и проверить main.
- [ ] Полный поиск DeepSeek-атрибуции за пределами scripts/.
- [ ] Оценить 7 уникальных веток; не удалять их до решения по интеграции.
- [ ] Удалить 154 подтверждённые ветки-кандидаты через GitHub UI после отдельной финальной проверки.


### Срез браузерной приёмки — 22.11.2026

- [x] Дело №1: Visual Smoke содержит реальные UI-маршруты failed, partial и perfect; partial запускается из изолированной копии сохранения до признания.
- [x] Дело №2: Visual Smoke содержит реальные UI-маршруты failed и partial; partial требует независимого подтверждения Лоры и не получает insight полного признания.
- [ ] Дело №2: полный маршрут признания Кейна через Джо → свидетельство о краже пузырька → допрос → формальное признание → идеальная концовка. Реализация в PR #163, ожидает CI.
- [ ] Дело №2: проверить последствия promise/social memory в реальном браузерном маршруте, повторные callbacks и reload после завершения.
- [ ] Ручная приёмка двух дел от чистого старта на desktop и mobile.


## Актуальный статус после PR #163 — 22.11.2026

- [x] PR #161 — repository polish и документация; Quality + Desktop/Mobile Visual Smoke PASS; merged.
- [x] PR #163 — полный браузерный маршрут признания Кейна: Джо подтверждает кражу пузырька, детектив проходит авторскую цепочку допроса, reload восстанавливает `murder_decision`, формальное признание открывает идеальную концовку; Quality + Visual Smoke PASS на одном head `6235619390ff7736c259804363a2bb92edc287cc`; merge commit `c0b91b470c14436aa808467b42fbf92ed514cb3a`.
- [x] Ветка `test/case-two-full-confession-browser-acceptance` закрыта без merge как устаревшая; актуальный вариант PR #163 перенесён на свежую main.
- [ ] Сквозной браузерный маршрут обещания Томасу: создание обещания в диалоге, фактическое обеспечение безопасности семьи, подтверждение Томасом, сохранение результата и отражение в его последующей памяти.
- [ ] Отдельный маршрут нарушения обещания и проверка, что юридический исход дела не меняется, но социальное последствие сохраняется.
- [ ] Повторные прохождения и идемпотентность наград/репутации/последствий.
- [ ] Ручная приёмка обоих дел от чистого старта до каждой концовки на desktop и mobile.
- [ ] UX/арт-аудит: меню, выбор дела, карта, доска, журнал, диалоги, архив, читаемость и доступность.


## Контрольная точка — 23.11.2026 (PR #178)

- [x] PR #178 объединён в `main` squash-коммитом `00e559501c6b56a6a419b11d64bc34eb23a667f2`; PR head `d7c75dad0f5b6a00dcadf0e2d6298a633accb8d6`.
- [x] На одном и том же PR head прошли все четыре проверки: Quality, Responsive Audit, Visual Smoke, Thomas Promise Acceptance.
- [x] Responsive Playwright audit охватывает 320, 360, 375, 390, 430, 768, 1024 и 1440 px; проверяет отсутствие горизонтального переполнения, сохранение намеренной прокрутки доски и геометрию мобильной панели.
- [x] Мобильные правила панели перенесены в финально загружаемый `responsive.css`; длинное действие закрытия дела занимает отдельную строку, подписи карты/ожидания/подсказки не обрезаются.
- [x] EventController использует FIFO-очередь модальных событий и показывает следующее окно только после Bootstrap `hidden.bs.modal`; dispose очищает очередь, повторный bind проверен регрессией.
- [x] Quality: PASS; Responsive: PASS; Visual Smoke: PASS; Thomas Promise Acceptance: PASS на SHA `d7c75da`.
- [ ] Следующий этап: интеграционно проверить восстановление телефонного разговора после полного reload приложения: тот же NPC, case-specific dialogue ID, node, transcript и ответы; отсутствие повторных эффектов памяти/времени/отношений.
- [ ] Проверить поведение очереди модальных окон при перезагрузке: не восстанавливать устаревшие transient-уведомления, но сохранять только сериализуемое состояние активного диалога через существующий `dialogueData`.
- [ ] После интеграционной проверки провести ручную UX-приёмку модальных окон и доски на desktop/mobile.
- [ ] Не начинать третье расследование до полной приёмки двух текущих дел и release checklist 1.0.

## Контрольная точка — 24.11.2026 (PR #179)

- [x] PR #179 объединён в main squash-коммитом 7eda2cb19b2284f2a7883adab36d9f4f234d0283; проверенный PR head 1cf5eff6753f0ceb266481fcadb4dbdc16caa0aa.
- [x] Все пять workflow прошли на одном SHA: Quality, Responsive Audit, Visual Smoke, Thomas Promise Acceptance, Modal UX Audit.
- [x] Длинные модальные диалоги ограничены высотой viewport через 100dvh; содержимое прокручивается внутри flex-body без выталкивания заголовка и кнопок за экран.
- [x] Универсальная модалка связана с заголовком через aria-labelledby; кнопка закрытия имеет доступное имя «Закрыть окно».
- [x] Modal UX Playwright audit проверяет 320×720, 390×844, 1440×900: длинное содержимое, внутреннюю прокрутку, видимость заголовка/крестика, отсутствие горизонтального overflow и закрытие Escape.
- [ ] Следующий UX-подэтап: проверка полного клавиатурного цикла (Tab/Shift+Tab, фокус внутри modal, возврат фокуса к инициатору), явная политика Escape для важных сюжетных окон, повторные открытия.
- [ ] Проверить 5–10 быстрых modal events в браузере и отсутствие потери/перестановки сообщений поверх FIFO unit-тестов.
- [ ] Интеграционно проверить сохранение/восстановление активного разговора после полного reload, без повторного применения эффектов.
- [ ] Ручная приёмка обоих расследований и release checklist 1.0; третье дело не начинать до закрытия этих пунктов.


## Контрольная точка — 24.11.2026 (PR #180, продолжается)

- [x] Добавлена циклическая клавиатурная навигация модального окна: Tab/Shift+Tab, включая фокус на корне окна; скрытые, disabled и отрицательные tabindex исключаются.
- [x] Фокус возвращается к исходному инициатору только после закрытия последнего окна очереди; dispose снимает обработчик и очищает состояние.
- [x] Добавлен Playwright-аудит клавиатуры на 320×720, 390×844 и 1440×900.
- [x] Добавлен Playwright-аудит 10 быстрых модальных событий: FIFO, отсутствие потерь, опустошение очереди и возврат фокуса.
- [x] Visual Smoke сравнивает сериализованную историю разговора и видимый DOM-транскрипт до/после reload.
- [x] Добавлены unit-тесты app-level проверки восстановления: корректный NPC/dialogue/case, устаревшее дело, чужой dialogue ID, отсутствующий NPC-диалог и отказ CallInterface.
- [ ] Проверить все пять workflow на одном SHA PR #180. На последнем проверенном head jobs оставались queued; queued не является PASS.
- [ ] После CI — принять PR, затем вручную пройти оба расследования и release checklist 1.0.
- [ ] Не начинать case-003 до завершения приёмки двух текущих расследований.


## Дополнение — 24.11.2026: Bootstrap opening race (PR #180)

- [x] Обнаружен race condition: между вызовом Bootstrap `show()` и добавлением CSS-класса `.show` следующие `modal:show` могли не попасть в очередь.
- [x] EventController отслеживает `show.bs.modal` через `modalIsShowing`; новые сообщения ставятся в FIFO до завершения открытия.
- [x] При `hide.bs.modal` флаг открытия сбрасывается и включается флаг закрытия; `hidden.bs.modal` очищает оба и открывает следующий элемент.
- [x] dispose снимает `show.bs.modal` listener и сбрасывает состояние lifecycle.
- [x] Добавлен unit regression, моделирующий Bootstrap до появления класса `.show`.
- [ ] Подтвердить Quality и Modal UX CI на одном последнем SHA; до этого не считать исправление принятым.


- [x] Дополнен тест восстановления звонка: после resume разрешено только событие `call:connected` с `resumed: true`; повторный `call:started` и повторные TTS/диалоговые события не допускаются.


# Контрольная точка — 24 ноября 2026 (PR #180, Escape policy)

- PR #180 остаётся открытым; main не изменена.
- Добавлена явная политика dismissible для универсальных модальных окон. По умолчанию окна остаются закрываемыми; dismissible: false скрывает крестик и блокирует Escape и клик по backdrop, не передавая эти события обработчикам Bootstrap.
- Состояние активного окна очищается при hidden.bs.modal; обработчик backdrop снимается в dispose().
- Добавлен unit regression для обязательного и обычного окна.
- Добавлен Playwright сценарий scripts/modal-dismissal-audit.mjs; он проверяет protected Escape/backdrop и стандартное закрытие Escape.
- Workflow Modal UX дополнен запуском этого сценария.
- Последний кодовый commit PR head: a55cca7ce94bc14a1d7399bc289ab37a810c75b4. После него обновлён этот handoff и повторно запускается CI.
- На момент фиксации workflow runs для нового head ещё не опубликованы в доступном статусе; результат CI не объявлять PASS.
- Следующее: проверить CI на последнем SHA, затем проверить конкретные сюжетные вызовы modal:show и выставить dismissible: false только там, где закрытие действительно обрывает обязательный выбор. После этого — save/load доски дедукции и гипотез.


# Контрольная точка — 24 ноября 2026 (PR #180, сохранение доски)

- Проверено: SaveController уже включает boardData в полный snapshot; App восстанавливает InvestigationBoard из boardData и привязывает её к активному делу. Повторную систему сохранений не создавали.
- Исправлено восстановление улик: занятые слоты теперь являются источником истины; evidenceOnBoard пересобирается из них, дубликаты, неизвестные слоты и объекты, не являющиеся уликами, отбрасываются.
- Добавлен Inventory.reconcileBoardEvidence(): улики на доске остаются предметами игрока, но убираются из доступного пула для повторного размещения. Вызов добавлен в bootstrap сразу после восстановления доски.
- Добавлен tests/board-persistence.test.mjs: round-trip для улик, альтернативных гипотез, истории, расследований происхождения, алиби и route questions; отдельные сценарии повреждённого snapshot, счётчиков ID, сброса при смене дела и согласования инвентаря.
- Последний кодовый commit: a643ed2385981925cffb8e2d5fd011f953ee2dd1.
- PR #180 открыт; main не затронута. CI на новом SHA пока не возвращён через доступный список workflow runs; не объявлять проверки PASS.
- Следующий шаг: проверить CI/тесты, затем добавить browser acceptance реального цикла «улика → доска → сохранение → reload → доска/инвентарь» на desktop и mobile. После этого — отдельные сценарии сохранения гипотез и реконструкции алиби.


## Контрольная точка — 24.11.2026 (PR #180, browser acceptance доски)

- [x] Добавлен Playwright-сценарий scripts/board-persistence-audit.mjs, запускаемый в Visual Smoke workflow.
- [x] Сценарий проходит отдельные контексты 390×844 и 1440×900; изолирует только ключи detective_archive_* и очищает их один раз, сохраняя тестовый save между reload через sessionStorage marker.
- [x] Проверяет реальный цикл: начать case-001 → получить guest_book → разместить в slot-1 → создать гипотезу и связать её с уликой → quickSave → reload → проверить доску, владение предметом и отсутствие дубликата в доступном пуле.
- [x] Проверяет обратный цикл: снять улику с доски → убедиться, что она вернулась в доступный инвентарь → сохранить и reload.
- [x] Проверяет изоляцию дел: перейти в case-002, убедиться, что улики/гипотезы/алиби и предметы case-001 не переносятся, сохранить и reload case-002.
- [x] Исправлен тестовый bootstrap: локальное хранилище очищается только при первом открытии контекста, а не перед каждым reload.
- Последний кодовый commit: d1fea608a46513b1f9bdc507b41f8e7651674c8; затем добавлена проверка смены дела commit ff4c07ceffca906d40d9758b7ee92ca5acf4d42e, и сохранение тестового save между reload commit d1fea608a46513b1f9bdc507b41f8e7651674c8.
- На SHA d1fea608a46513b1f9bdc507b41f8e7651674c8 пять workflow созданы, все jobs на момент проверки имели статус queued. Это не PASS; нужно дождаться завершения всех пяти на одном SHA.
- PR #180 открыт, main не затронута. Следующий шаг: проверить Quality, Responsive, Visual Smoke (включая новый board audit), Thomas Promise Acceptance и Modal UX; устранить все реальные падения и повторить CI на итоговом SHA.
- После CI — ручная приёмка двух расследований и release checklist 1.0. Не начинать case-003 до завершения.


## Контрольная точка — 24.11.2026 (PR #180, расширение browser acceptance)

- [x] Уточнён DOM-контракт теста: `.board-slot[data-slot-id="slot-1"] .slot-evidence-name` и `#evidence-pool [data-evidence-id="guest_book"]` соответствуют реальной разметке BoardUI; `#loading-screen` создаётся динамически LoadingScreen и удаляется после старта.
- [x] Подтверждено по данным case-001, что `guest_book` — реальная доступная улика (`takeable: true`, `isEvidence: true`), а не выдуманный fixture.
- [x] Browser acceptance расширен: после reload проверяется не только базовая гипотеза, но и изменение формулировки/история, альтернативная версия с общей группой, а также sourced alibi claim с точностью и неопределённостью.
- [x] Проверка снятия улики и повторного сохранения остаётся в сценарии; отдельно проверяется изоляция case-001 → case-002 и повторный reload нового дела.
- Последний кодовый commit: 2fd538544f106a7abe60355daf2dbf2bd65eb6f9.
- PR #180 остаётся открытым, main не изменена. На предыдущем проверенном SHA af7e2d45d2d8ae829cd5bf434d7979f38d2407de Actions были queued; на новом SHA 2fd538544f106a7abe60355daf2dbf2bd65eb6f9 workflow runs пока не опубликованы в API. Ни один CI результат не считать PASS.
- Следующий шаг: проверить Actions на новом SHA; при доступности логов устранить падения. Затем добавить/проверить UI-level сценарии source inquiry, истории свидетельских показаний и полной ручной приёмки двух расследований.


## Контрольная точка — 24.11.2026 (PR #180, происхождение свидетельств)

- [x] Расширен Playwright browser acceptance на 320×720, 390×844 и 1440×900: сценарий создаёт утверждение портье со ссылкой на слух, отдельное личное наблюдение владельца бара, связывает утверждение с гипотезой, открывает проверку слуха через UI, добавляет свидетельский источник и закрывает проверку собственным выводом.
- [x] После полного reload сценарий проверяет восстановление статуса проверки, её источника, заметки и вывода детектива, а также сохранение `directObservation` и ссылок на слух в NPC memory.
- [x] Добавлен `tests/source-provenance.test.mjs`: непроверенное сообщение не маркируется как личное наблюдение; неизвестный слух и отсутствующий источник отклоняются; дублирующие leads блокируются; данные доски и памяти восстанавливаются.
- Последний кодовый commit: ffa8e9a69af39edf33dffe0c3570954a6bc70a87.
- PR #180 открыт, `main` не изменена. Для последнего проверенного SHA `893fb4964a2e7134bf676390a922d856f31bf752` GitHub Actions зарегистрировал семь запусков; все jobs оставались `queued` с `runner: null`. CI PASS не подтверждён.
- [ ] Подтвердить запуск и PASS всех пяти workflow на актуальном SHA, включая Visual Smoke с расширенным browser acceptance.
- [ ] Затем проверить реальное происхождение слухов и показаний в двух сюжетных делах: не только синтетические acceptance fixtures, но и authored dialogue data, включая независимость источников, пересмотренные показания и противоречия.

## Контрольная точка — 24.11.2026 (PR #180, независимость свидетельств и данные обоих дел)

- [x] Исправлена доменная проверка source inquiry: первоначальный свидетель слуха не может подтвердить собственное сообщение повторным показанием; два заявления одного NPC не считаются независимыми.
- [x] Для показаний, добавляемых как независимый источник, требуется `directObservation: true`; пересказ слуха другим NPC не принимается как независимое подтверждение, даже если свидетель лично слышал этот пересказ и claim всё ещё ссылается на исходный rumor ID.
- [x] В source inquiry сохраняются исходные свидетели (`originSources`) и происхождение добавленных показаний (`npcId`, `sourceName`, `directObservation`); поля восстанавливаются после reload. Для старых открытых проверок источник вычисляется из существующих statements.
- [x] Интерфейс показывает имя свидетеля и тип его наблюдения, а список выбора предлагает только личные наблюдения свидетелей, не связанных с исходной цепочкой слуха.
- [x] В первое расследование добавлены 19 содержательных claims в пяти диалогах: портье, горничная, Элиас, Виктория и коронер. Сохранены ограничения наблюдений: неизвестная личность женщины, неподтверждённый запах, пересказ угрозы, непроверенное алиби и предварительные отпечатки.
- [x] Во втором расследовании явный `directObservation` добавлен к четырём ранее неразмеченным личным показаниям; существующий пересказ Джо о сообщении Лоры остаётся `false` и связан с ID слуха.
- [x] Добавлены `tests/case-testimony-provenance.test.mjs` и расширения `tests/source-provenance.test.mjs`/`scripts/board-persistence-audit.mjs` для проверки происхождения, независимости, пересказов, исправления показаний и сохранения после reload.
- [x] Обновлён `docs/CASE_PACK_AUTHORING.md`: описан контракт claims и запрет считать пересказы независимым подтверждением.
- Последний кодовый коммит на текущем этапе: `f3fec70f1489823eb3375db0731e1e4824781df1`.
- PR #180 остаётся открытым; `main` не изменялась. Workflow runs и check-runs доступны, но семь jobs для последнего проверенного SHA остаются `queued` без назначенного runner. PASS не заявлять.
- [ ] Разобраться с очередью GitHub Actions (jobs имеют `runner: null`), получить реальные CI результаты и исправить любые падения до слияния.
- [ ] Провести полноценную браузерную приёмку двух сюжетных дел и проверить, что claims регистрируются при реальном прохождении диалогов, а не только существуют в данных.

## Продолжение — 24.11.2026: интеграция claims и проверка цепочек слухов

- [x] Добавлен integration test `tests/dialogue-claim-integration.test.mjs`: проверяет, что `DialogueEngine` записывает claim при фактическом входе в узел показания, добавляет `dialogueId`/`nodeId` и не записывает claim повторно при выходе из узла.
- [x] Добавлен workflow `.github/workflows/quality-gate.yml`: `npm run build` (синтаксис, валидация данных, весь `node --test`) плюс браузерная проверка сохранения доски и visual smoke. Workflow запускается на PR, push в текущую audit-ветку и вручную.
- [x] Исправлена область фильтрации свидетелей: список независимых источников теперь вычисляется отдельно для каждого слуха. Личное наблюдение, связанное с другим слухом, не блокируется глобально; источник исходной цепочки по-прежнему исключён.
- [x] Расширены browser acceptance и unit tests: два разных слуха, независимый свидетель, пересказ того же слуха и свидетель, связанный с другой цепочкой. Доменный слой разрешает последнее только для независимой проверки другого слуха.
- Последние изменения: `assets/js/ui/boardUI.js`, `tests/dialogue-claim-integration.test.mjs`, `scripts/board-persistence-audit.mjs`, `tests/source-provenance.test.mjs`, `.github/workflows/quality-gate.yml`.
- [ ] Разобраться с доступностью GitHub-hosted runners: jobs остаются `queued` с `runner: null`; получить реальный отчёт `npm run build` и браузерных проверок. Не отмечать CI как PASS до фактического завершения.
- [ ] После CI пройти браузерную приёмку обоих дел и проверить регистрацию всех authored claims при реальном прохождении диалогов.

- [x] Дополнен `tests/case-testimony-provenance.test.mjs`: каждый claim-узел проверяется на достижимость из стартового узла или условных точек входа по графу ответов. Это ловит сюжетные утверждения, которые есть в данных, но игрок никогда не может услышать.
- [x] Браузерный аудит проверяет две отдельные цепочки слухов: источник, связанный со слухом A, скрывается в проверке A, но может быть предложен для проверки B, если не зависит от B.

- [x] Дополнительно выровнена фильтрация UI и доменной модели: при определении исходных свидетелей учитываются только активные claims. Исправленные/заменённые показания больше не блокируют новое независимое личное наблюдение того же NPC.
- [x] Добавлен регрессионный сценарий: старое показание портье, связанное со слухом, заменяется новым личным наблюдением; другое активное сообщение сохраняет цепочку слуха, а новое показание портье может быть добавлено как независимый источник.
- Проверка Actions на SHA `b34c8aa` была историческим наблюдением; актуальный статус см. в последнем checkpoint ниже.
- [x] Проверены новые Actions на актуальном кодовом SHA `9d9958355e2bf1bd69460f1e0ebca0805ddb93de`: семь проверок зарегистрированы, но остаются `queued`; ни один runner не назначен. CI PASS не подтверждён.

## Продолжение — 24.11.2026: проверка claims на реальных графах диалогов

- [x] Расширен `tests/dialogue-claim-integration.test.mjs`: теперь тест загружает реальные диалоги обоих расследований (пять диалогов дела 001 и три дела 002), строит маршрут к каждому authored claim-узлу и проходит его через настоящий `DialogueEngine`.
- [x] Для каждого claim проверяется, что он записывается ровно один раз, только при достижении соответствующего узла, с правильными `npcId`, `dialogueId`, `nodeId` и `directObservation`.
- [x] Ветка обновлена до `9d9958355e2bf1bd69460f1e0ebca0805ddb93de`; PR #180 остаётся открытым, `main` не изменялась.
- [x] GitHub Actions для этого SHA зарегистрировал семь проверок, но все остаются `queued`, runner не назначен; CI PASS не подтверждён.
- [ ] После восстановления выполнения CI — браузерная приёмка обоих дел на desktop/mobile, включая все концовки и фактические сюжетные переходы.

## Продолжение — 24.11.2026: разбор первых реальных CI-падений

- [x] Responsive audit на кодовом SHA `8a34ee8d5bdc925460a7833beb967254d8605174` прошёл.
- [x] По логам Quality checks выявлены 7 падений: некорректный порядок валидации stale dialogue snapshot, устаревшие фикстуры source inquiry, нестабильное сравнение JSON-снимков, сравнение объектов из разных VM realm и неверная передача нормализованного ID узла в эффекты диалога.
- [x] Исправлен порядок восстановления диалога: snapshot другого дела отклоняется до вызова NPC dialogue resolver.
- [x] Исправлена передача `this.currentNode` в обработчик эффектов: claims теперь получают стабильный `nodeId`, включая стартовые и финальные узлы.
- [x] Source inquiry тесты обновлены под реальный контракт: исходный пересказ не принимается как независимое показание; для подтверждения используется другое личное наблюдение с NPC ID.
- [x] Сериализация source inquiry всегда нормализует `originSources` в массив; проверка round-trip не зависит от порядка ключей JSON.
- [x] События resume-call в тесте нормализуются через JSON перед сравнением, чтобы исключить различия прототипов VM realm.
- [x] Modal keyboard audit теперь ждёт фактическое событие `hidden.bs.modal` перед проверкой возврата фокуса; EventController дополнительно фиксирует opener на границе Bootstrap `show.bs.modal`.
- [x] Добавлена проверка, что opener действительно сохранён до закрытия модального окна.
- [ ] Проверить CI на актуальном head `4c8a20e7b82d239dd5c116c36eea0e7eedc23700`; новый push Quality gate пока queued. Не считать исправления прошедшими до фактического результата.
- [ ] После Quality gate — проверить browser persistence, modal UX, promise acceptance, responsive и visual smoke на одном SHA.

- [x] На последнем кодовом checkpoint применены исправления из CI-лога; после них добавлен дополнительный capture opener на `show.bs.modal` и проверка его сохранения.
- [ ] Последний branch head после синхронизации документации: `1dc09d6a8460d2221816a527ca6f543d1c05490c`. Для него семь workflow runs зарегистрированы, но все jobs всё ещё `queued` и имеют `runner: null`; результатов повторного Quality gate пока нет.


## Контрольная точка — 01.12.2026: актуальная приёмка PR #180

- Проверен актуальный PR head: `488cab761e3fb8f4ed607d76f001a6ad780c919a`; PR #180 открыт, base `main`, ветка опережает `main` на 183 коммита и не отстаёт от неё. `main` не изменялась.
- На одном и том же SHA `488cab7` завершились успешно все шесть обязательных workflow:
  - Modal UX audit — success;
  - Responsive audit — success;
  - Thomas promise acceptance — success;
  - Quality checks — success;
  - Visual smoke — success;
  - Quality gate — оба job (`build-and-tests`, `browser-persistence`) success.
- В Quality gate выполнены `npm run build` и браузерные проверки сохранения доски / visual smoke. Это подтверждает автоматические проверки на данном SHA, но не заменяет ручную игровую приёмку.
- Изменения PR охватывают модальные окна, FIFO-очередь событий, восстановление диалога, claims и provenance показаний, тесты и acceptance scripts.
- [x] Автоматические workflow PR #180 на актуальном SHA — PASS.
- [x] Автоматические browser audits модальных окон, responsive, persistence и visual smoke — PASS.
- [ ] Ручное прохождение обоих расследований от начала до конца на desktop.
- [ ] Ручное прохождение обоих расследований на узком мобильном viewport и проверка критичных переходов.
- [ ] Проверка шести маршрутов концовок и повторного прохождения игроком в браузере.
- [ ] Финальная приёмка визуала, читаемости, ошибок и готовности релизной сборки 1.0.
- Merge gate остаётся закрытым до завершения перечисленной ручной приёмки. Не сливать PR и не менять `main` раньше.


## Контрольная точка — 01.12.2026: повторный CI после обновления handoff

- Текущий PR #180 HEAD: `23cbb6694edafc8f49eea1f7aed0c8a16a75669f`; PR открыт, base `main`, mergeable. `main` не изменялась.
- На одном актуальном SHA успешно завершены:
  - Modal UX audit — PASS;
  - Responsive audit — PASS;
  - Thomas promise acceptance — PASS;
  - Quality checks — PASS;
  - Visual smoke — PASS;
  - Quality gate — оба job PASS (`build-and-tests`, `browser-persistence`).
- Visual Smoke сохранил артефакт `ghost-signal-visual-smoke` (18.3 MB), включая desktop/mobile скриншоты.
- Unit coverage `tests/alternate-endings.test.mjs` подтверждает выбор authored perfect/partial/failed outcome для обоих дел и социальное последствие нарушенного обещания Томасу. Это автоматическая проверка резолвера, а не ручное прохождение шести маршрутов игроком.
- [x] Повторный CI на текущем HEAD PR #180 — PASS.
- [x] Автоматическая проверка выбора authored исходов обоих расследований — PASS.
- [ ] Ручное прохождение обоих расследований от начала до конца на desktop.
- [ ] Ручная проверка критичных переходов на мобильной ширине.
- [ ] Игровая проверка всех шести маршрутов концовок и повторного прохождения.
- [ ] Финальная ручная приёмка визуала, читаемости, ошибок и готовности релизной сборки 1.0.
- Не сливать PR и не создавать релиз до завершения оставшейся приёмки. Не подменять ручную проверку результатами unit/Playwright smoke.


## Уточнение приёмки 1.0 — 01.12.2026

Повторная проверка `scripts/visual-smoke.mjs` показала, что автоматическая браузерная приёмка уже покрывает существенно больше, чем первоначально было записано:

- [x] Case 001: failed ending через реальное подтверждение отказа от дела.
- [x] Case 001: partial ending через интерфейс дедукции без полного признания Мэри.
- [x] Case 001: perfect ending через полную цепочку показаний, улик и дедукции.
- [x] Case 002: failed ending через реальное подтверждение отказа от дела.
- [x] Case 002: partial ending при наличии независимых подтверждений, но без полного признания Кейна.
- [x] Case 002: perfect ending через полную цепочку показаний, признание и дедукцию.
- [x] Все шесть исходов проходят в Playwright smoke для desktop (1440×900) и mobile (390×844).
- [x] В том же smoke проверяются реальные UI-взаимодействия, критические улики, сохранение/перезагрузка, восстановление прерванных диалогов, повторный запуск дела и сброс активного прохождения без потери истории.
- [x] На актуальном PR HEAD `d3927e6810199c8ff837de85236a1aee6d4e7027` все семь зарегистрированных workflow завершились success.
- [ ] Ручное прохождение обоих расследований владельцем проекта на целевом устройстве/в обычном браузере — отдельная пользовательская приёмка, не заменяемая CI.
- [ ] После ручной приёмки — закрыть release checklist и принять решение о merge/release.

**Важное разграничение:** шесть концовок уже имеют автоматическое end-to-end покрытие; они не должны оставаться помеченными как непроверенные автоматикой. Ручная приёмка остаётся отдельным последним подтверждением игрового опыта.


## Актуальная контрольная точка — 01.12.2026 15:03 (UTC+3)

Проверено непосредственно в GitHub:
- PR #180 открыт, target `main`, состояние mergeable = true.
- Текущий HEAD ветки `test/modal-keyboard-focus-audit`: `fc81dca164b1d6cee8eb351e8b7c220efd3c3a67`.
- На этом точном HEAD завершились успешно все 7 записей workflow: Quality checks, Thomas promise acceptance, Visual smoke, Modal UX audit, Responsive audit и два запуска Quality gate.
- Артефакт `ghost-signal-visual-smoke` существует, не истёк, размер 18,745,637 байт.
- В Visual Smoke автоматизированы шесть исходов (failed/partial/perfect для обоих дел), desktop 1440×900 и mobile 390×844, а также сохранение/reload, восстановление диалога, replay и reset.
- [x] Автоматические проверки PR на текущем HEAD — PASS.
- [x] Артефакт desktop/mobile Visual Smoke доступен — подтверждено метаданными GitHub Actions.
- [ ] Владелец проекта запускает игру локально из этого HEAD и проходит оба дела целиком без тестовых фикстур.
- [ ] Владелец подтверждает удобство диалогов, доски, улик и финальных отчётов в реальном прохождении.
- [ ] После положительной ручной приёмки — отдельное решение о merge PR #180 и выпуске 1.0.

**Текущий gate:** код и автоматические проверки готовы к пользовательской приёмке; релиз 1.0 пока не объявлен. Не сливать PR и не менять `main` без явного завершения приёмки. Не добавлять функции вне scope 1.0.


## Контрольная точка — 01.12.2026: полный CI завершён, пользовательский тест перенесён в последний gate

- PR #180 открыт, base `main`, mergeable = true; текущий кодовый HEAD: `10e8824c153d325638f11b0cb192be75a100f6b0`.
- Все 7 workflow на этом точном SHA завершились `success`:
  - Quality checks;
  - Thomas promise acceptance;
  - Modal UX audit;
  - Responsive audit;
  - Visual smoke;
  - Quality gate — build/tests;
  - Quality gate — browser persistence.
- Артефакт `ghost-signal-visual-smoke` доступен, не истёк, 18,649,742 байта.
- В `package.json` уже указана версия `1.0.0`, Node.js `>=20`; `npm run build` выполняет syntax check, game-data validation и весь Node test suite.
- Игра является браузерным приложением с локальным Node.js static server (`npm start`, адрес `http://127.0.0.1:4173`); EXE/desktop installer в текущем scope не заявлен и не должен подразумеваться.
- PR содержит исправления production flow, тесты, браузерные acceptance scripts и документацию; `main` не изменялась.
- [x] Полный CI на текущем кодовом HEAD — PASS.
- [x] Desktop/mobile visual smoke artifact создан и доступен.
- [ ] Финальный release-preparation pass: проверить README и инструкции запуска, версию/метаданные, лицензию, release notes и отсутствие временных тестовых артефактов в отслеживаемых файлах.
- [ ] Подготовить релизный кандидат и зафиксировать конечный scope 1.0.
- [ ] **Последний пользовательский gate:** владелец проекта проходит оба расследования целиком и подтверждает игровой опыт.
- [ ] После положительной приёмки — merge PR #180 и публикация версии 1.0.0.

**Порядок изменён по решению владельца:** ручное тестирование выполняется в самом конце, после технической стабилизации и подготовки релиза. До этого не просить владельца запускать промежуточные версии. Не объявлять 1.0 выпущенной до финального пользовательского gate.


## Контрольная точка — 01.12.2026: release preparation

- PR #180 открыт; base `main`; mergeable = true.
- Последний подтверждённый зелёный HEAD: `93bbcf6d3c312fcddf6b1b7d14addecf29276ac8`.
- Все 7 workflow на этом точном SHA завершились success: Quality checks, Modal UX, Thomas Promise, Responsive, Visual Smoke и два Quality Gate jobs.
- Добавлена MIT License, согласованная с `package.json`.
- Добавлен конечный `docs/RELEASE_CHECKLIST.md`.
- README обновлён: он больше не описывает автоматическую приёмку как незавершённую.
- Подготовлен draft `docs/RELEASE_NOTES_1.0.0.md`.
- [x] CI на текущем релизном кандидате — PASS.
- [x] Release checklist — добавлен.
- [x] License — добавлена.
- [x] README status — актуализирован.
- [x] Release notes draft — подготовлен.
- [ ] Финальный review владельцем и решение о прохождении двух дел (последний пользовательский gate).
- [ ] После принятия — merge PR #180, проверка CI на main, tag/release `v1.0.0`.

Не менять `main` и не публиковать релиз до последнего пользовательского gate.


## Контрольная точка — 01.12.2026: последний CI перед пользовательским gate

- PR #180, ветка `test/modal-keyboard-focus-audit`, base `main`; проверенный релизный кандидат: `8b96dc243a5ef5615e257ed0999115c3f3ae63f6`.
- Все 7 workflow на этом точном SHA завершились `success`: Quality checks, Modal UX audit, Thomas promise acceptance, Responsive audit, Visual smoke и оба Quality gate runs.
- Release checklist, README и Release Notes синхронизированы с этим SHA.
- [x] Полный CI на последнем релизном кандидате — PASS.
- [x] Документация релиза синхронизирована с последним зелёным кандидатом.
- [ ] Последний пользовательский gate: владелец проходит оба расследования целиком и подтверждает готовность.
- [ ] После подтверждения — merge PR #180, CI на `main`, публикация тега/release `v1.0.0`.

**Решение по процессу:** не просить владельца тестировать промежуточные коммиты. Следующий пользовательский запуск — финальный кандидат после завершения всей технической подготовки. До этого не менять `main`, не сливать PR и не публиковать релиз.


## Контрольная точка — 01.12.2026: CI завершён на релизном кандидате

- PR #180 HEAD `d44217ccf97cc54d32783ac055aade9f5847795e`, base `main`, открыт и mergeable.
- Все 7 workflow на этом точном SHA завершились success: Quality checks, Thomas promise acceptance, Modal UX audit, Responsive audit, Visual smoke и два Quality gate jobs.
- [x] Полный CI на текущем кандидате — PASS.
- [x] Документация релиза синхронизирована с кандидатом `d44217cc`.
- [ ] Последний пользовательский gate: владелец проходит оба расследования целиком.
- [ ] После принятия — merge PR #180, CI на main, tag/release `v1.0.0`.

Ручное тестирование остаётся последним этапом по решению владельца. До него не менять `main`, не сливать PR и не публиковать релиз.


## Контрольная точка — 01.12.2026: зелёный CI на актуальном кандидате

- PR #180 HEAD `aa25a82435298cb9acc52a5531c2d465921bfe7d`, base `main`, открыт и mergeable.
- Все 7 workflow на этом точном SHA завершились success: Quality checks, Thomas Promise, Modal UX, Responsive, Visual Smoke и два Quality Gate jobs.
- [x] Полный CI на текущем кандидате — PASS.
- [x] README, release checklist и release notes синхронизированы с текущим кандидатом.
- [ ] Последний пользовательский gate: владелец проходит оба расследования целиком.
- [ ] После принятия — merge PR #180, CI на main, tag/release `v1.0.0`.

Ручное тестирование остаётся последним этапом. До него не менять `main`, не сливать PR и не публиковать релиз.


## Контрольная точка — 01.12.2026: актуальный кандидат подтверждён

- PR #180 HEAD `81a4fe6e2c7c542176325ed316c6d0dc9b384e88`, base `main`, открыт и mergeable.
- Все 7 workflow на этом точном SHA завершились success: Quality checks, Thomas Promise, Modal UX, Responsive, Visual Smoke и два Quality Gate jobs.
- [x] Полный CI на актуальном кандидате — PASS.
- [x] README, release checklist и release notes синхронизированы с точным SHA кандидата.
- [ ] Последний пользовательский gate: владелец проходит оба расследования целиком.
- [ ] После принятия — merge PR #180, CI на main, tag/release `v1.0.0`.

Ручное тестирование остаётся последним этапом по решению владельца. До него не менять `main`, не сливать PR и не публиковать релиз.


## Контрольная точка — 01.12.2026: техническая приёмка закрыта

- PR #180 HEAD `049959cc6d7a61175062f312a05017a605b972d7`, base `main`, открыт и mergeable.
- Все 7 workflow на этом точном SHA завершились success: Quality checks, Thomas Promise, Modal UX, Responsive, Visual Smoke и два Quality Gate jobs.
- [x] Полный CI на текущем кандидате — PASS.
- [x] README, release checklist и release notes синхронизированы с точным SHA кандидата.
- [x] Техническая подготовка релизного кандидата завершена.
- [ ] Последний пользовательский gate: владелец проходит оба расследования целиком.
- [ ] После принятия — merge PR #180, CI на main, tag/release `v1.0.0`.

Не добавлять новые функции в 1.0. Ручное тестирование остаётся последним этапом. До него не менять `main`, не сливать PR и не публиковать релиз.
