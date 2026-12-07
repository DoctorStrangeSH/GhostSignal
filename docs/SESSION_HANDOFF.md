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

- PR #173 объединён в `main` squash-коммитом `d681a26a5b6162bda5cb2879834319a7c2873802`; это текущий `main`.
- На PR head `92a58bee9c057c8ab82c9ebf36a9ed3b9b113046` прошли Quality **592/592**, Visual Smoke PASS и Thomas Promise Acceptance PASS.
- Сквозной Playwright-сценарий проверяет обе ветви обещания Томасу в изолированных браузерных контекстах: fulfilled и broken; reload; доверие; долговременную память; реакцию NPC при новом запуске дела.
- Проверка нового расследования ожидает `past_broken_promise_opening`, отделяя долговременную память от локального `promise_broken_opening`.
- PR #173 менял только workflow и acceptance script; игровая логика не менялась.
- Post-merge Quality на main: 110 JS-файлов синтаксически корректны, game-data validation PASS, **592/592** unit tests PASS. GitHub Pages build/deployment PASS.
- PR #173 закрыт с merge. Следующий этап: повторная приёмка двух дел (failed/partial/perfect), сохранений/сбросов/повторных прохождений, социальные последствия, затем UX/арт-аудит и release checklist 1.0. Третье дело пока не начинать.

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

## Актуальное состояние — 23.11.2026, после PR #168

- `main`: `443e3543cd9bf12dc7d3e1b84aa84b8db5849af6` (squash merge PR #168).
- PR #166, #167 и #168 закрыты с merge.
- PR #168 добавил только интеграционный тест `tests/event-controller.test.mjs`: реальные обработчики `case:solved` / `case:failed` с настоящими `NPCMemoryService` и `ReputationSystem`; проверяются broken-статус, доверие, long-term memory, фракционная репутация, save/load и идемпотентность.
- Quality checks PASS: **588/588**, 0 failed. Visual Smoke PASS на том же head `0bce0a8119b4ed797d2c7ef5aca0a4b1579a7363` (desktop 1440×900 и mobile 390×844).
- Игровой код PR #168 не менял.

### Следующий шаг — браузерная приёмка положительного маршрута обещания Томасу

1. В чистом изолированном сохранении открыть дело №2 и в настоящем UI получить доступ к ветке Томаса с корректными условиями доверия/давления.
2. Выбрать ответ с обещанием; проверить, что запись создана именно через выбор ответа.
3. Пройти настоящее признание Кейна через authored dialogue и получить `full_confession_kane`.
4. Выполнить условие поддержки Джо (`joe-reassures-thomas-after-threat`), затем через диалог Джо организовать укрытие. Само предложение укрытия не считать доказательством прибытия.
5. Вернуться к Томасу, пройти узел подтверждения безопасности семьи и получить `thomas_family_protected`.
6. Проверить `fulfilled`, однократное изменение доверия, реакцию Томаса, долгосрочную память и сохранение после reload.
7. Отдельным чистым прогоном не обеспечивать защиту, завершить дело и проверить `broken`, социальные последствия и неизменность установленного виновного.

Затем: повторные прохождения без двойных наград/репутации/событий; ручная приёмка двух дел от чистого старта на desktop/mobile; UX/арт-аудит; release checklist 1.0. Не начинать третье дело.

### Правила

- Все изменения — через reviewable PR; не вливать до PASS Quality checks и Visual Smoke на одном SHA.
- После каждого этапа обновлять Roadmap и Handoff с точным head, результатами проверок и merge SHA.
- Не менять игровую механику только ради упрощения теста; UI-путь должен пройти через authored dialogue и штатные события.
- Сохранять уникальные ветки; удалять только подтверждённо слитые и неиспользуемые.

---

## Актуальное состояние — 23.11.2026, после PR #165

- `main`: `205bbf9bb273c2643a1ab35ad1413c8591ddc509` (squash merge PR #165).
- PR #165 закрыт с merge. Quality checks и Visual Smoke завершились PASS на одном head `27089d4fe51270c1d140b30ba9011e0ba53d6260`.
- Изменён только `tests/dialogue-memory.test.mjs`: регрессия подтверждает создание обещания через выбор ответа, отказ засчитывать признание Кейна как исполнение, точный триггер `thomas_family_protected`, идемпотентность награды и сохранение статуса/доверия/долгосрочной памяти после восстановления.

### Следующий шаг — браузерная приёмка обещания Томасу

1. В реальном UI дать Томасу обещание после корректного диалога и условий доверия/давления.
2. Получить полное признание Кейна через настоящий допрос.
3. Через Джо организовать временное безопасное место; не считать одно предложение укрытия доказательством прибытия семьи.
4. Вернуться к Томасу и получить его независимое подтверждение, что мать добралась.
5. Проверить `promise_status=fulfilled`, однократное изменение доверия, сохранение после reload и последующую реакцию Томаса.
6. Отдельным изолированным прогоном не обеспечивать защиту, завершить дело и проверить `promise_status=broken` и социальные последствия.

Затем: повторные прохождения без двойных наград/событий; ручная приёмка двух дел на desktop/mobile; UX/арт-аудит; release checklist 1.0. Не начинать третье дело.

### Правила

- Все изменения — через reviewable PR; не вливать до PASS Quality checks и Visual Smoke на одном SHA.
- Обновлять Roadmap и Handoff после каждого этапа.
- Сохранять уникальные ветки; удалять только подтверждённо слитые и неиспользуемые.

---

# Ghost Signal — актуальная передача контекста (22.11.2026)

## Текущее состояние main

- `main` = `c0b91b470c14436aa808467b42fbf92ed514cb3a` (PR #163).
- PR #161 merged: README, roadmap, handoff и hygiene docs; Quality + Desktop/Mobile Visual Smoke PASS.
- PR #163 merged: браузерный маршрут полного признания Кейна. Джо даёт независимое свидетельство о краже пузырька; допрос проходит через authored nodes; reload посреди разговора восстанавливает `murder_decision`; формальное признание выдаёт `full_confession_kane`; реальная форма дедукции приводит к идеальной концовке дела №2.
- PR #163 Quality checks и Visual Smoke PASS на точном head `6235619390ff7736c259804363a2bb92edc287cc`. Merge commit `c0b91b470c14436aa808467b42fbf92ed514cb3a`.
- PR #162 закрыт без merge: его head был основан на устаревшей main; изменения перенесены в актуальную ветку PR #163.
- PR #159: восстановление активного диалога после reload; PR #161: repository polish; оба merged.

## Что уже проверено

- Дело №1: браузерный Visual Smoke содержит failed, partial и perfect исходы; perfect проходит через реальный UI до дедукции.
- Дело №2: браузерный Visual Smoke содержит failed и partial исходы; perfect теперь также проходит через реальный UI до признания, reload и финальной дедукции.
- Unit/integration coverage: выбор концовок, обещания, доверие/сотрудничество NPC, ложные обвинения, социальные последствия, репутационные бонусы и сохранение памяти после save/load.
- Это не заменяет ручную приёмку полного пути от чистого старта.

## Следующие задачи — фиксированный порядок

1. Browser acceptance обещания Томасу: сделать обещание в настоящем диалоге, затем отдельно обеспечить безопасное место через Джо и получить подтверждение Томаса; проверить `promise_status=fulfilled`, сохранение и последующую память NPC.
2. Отдельная ветка/сохранение для нарушения обещания: не выполнить защиту, закрыть дело и проверить `promise_status=broken` и социальное последствие без изменения установленного виновного.
3. Проверить повторные прохождения и отсутствие двойных наград/репутации/социальных событий.
4. Провести ручную приёмку обоих дел от чистого старта, desktop и mobile.
5. Выполнить UX/арт-аудит и подготовить release checklist 1.0.
6. Не начинать третье дело и крупные новые механики до завершения 1.0.

## Репозиторий и ветки

- Последний аудит: 164 ветки; 154 exact-SHA кандидата на удаление; 7 веток с уникальными коммитами и 3 служебные сохранены. Фактическое удаление не выполнялось.
- Уникальные ветки нельзя удалять до отдельной интеграционной оценки.
- Полный поиск авторских пометок за пределами `scripts/` остаётся NOT DONE.
- Все изменения вносить через reviewable PR; не сливать при красных или незавершённых Quality/Visual checks.
- После каждого этапа обновлять `REFACTORING_ROADMAP.md` и этот handoff: точный head, результаты проверок, merge SHA, DONE/NOT DONE.

---

# Исторические записи handoff

## Результат аудита веток — 22.11.2026

- Всего веток: 164.
- 154 ветки: exact SHA совпадает с head SHA слитого PR — безопасные кандидаты на удаление.
- 7 веток содержат уникальные коммиты и расходятся с main; сохранять.
- 3 служебные ветки: main и два cleanup потока.
- GitHub-интеграция в текущей сессии не предоставляет DELETE branch, поэтому ветки фактически не удалялись.
- Подробный список семи уникальных веток и сравнения — в `docs/REPOSITORY_HYGIENE.md`.

## Активная работа

- PR #159 merged в `main` (merge commit `62cc7b2802b7fb4a209aa7e79a40d7c361e1fe76`); Quality checks и Desktop/Mobile Visual Smoke PASS на точном head `c74dc9ff7a140bd7498acb5fd284f8607b4cc908`.
- Ветка полировки: `chore/repository-polish-after-dialogue-merge`.
- README переработан; аудит гигиены и дорожная карта обновлены; добавлен полный срез аудита 164 веток.
- Пять скриптов каталога `scripts/` проверены на DeepSeek-атрибуцию: совпадений нет; GitHub Code Search по трём вариантам также не дал совпадений.
- PR #161 Quality checks и Desktop/Mobile Visual Smoke PASS на точном head `8ac31b07a1f2eaa0e41f4371e609dba63cfcd494`.
- 154 ветки являются кандидатами на удаление после финальной ручной проверки; 7 уникальных веток и 3 служебные сохранены. Физическое удаление недоступно из текущей GitHub-интеграции.
- Старые записи передачи контекста сохранены ниже для истории; актуальные решения и статусы указаны в этом верхнем разделе.

## Следующие шаги

1. PR #161 имеет два зелёных workflow на точном head; проверить финальный diff и слить PR #161.
2. Проверить итоговый `main` и обновить release handoff.
3. Завершить полный аудит авторских пометок по исходникам за пределами `scripts/`.
4. Провести поиск однозначных DeepSeek-комментариев по исходникам приложения. Удалять только авторские пометки, не смысловые комментарии.
5. Сверить ветки с PR и уникальными коммитами; удалять только подтверждённо слитые ветки.
6. Пройти полный браузерный допрос Кейна: доказательства, цепочка диалога, формальное признание, reload между ответами и последствия.
7. Пройти реальные маршруты обоих дел до partial / perfect / failed исходов.
8. Сверить Roadmap и критерии выпуска 1.0.

## Правила

- Не вливать изменения с незавершёнными или красными проверками.
- Не создавать case-003 до завершения браузерной приёмки двух существующих дел.
- После каждого этапа обновлять Roadmap и Handoff с честными DONE / NOT DONE.

---

## 2026-11-22: PR #159 — устранение гонки модальных окон в Visual Smoke

- PR #159 перенесён на актуальную main после merge PR #158; Quality checks PASS: 583/583. PR #159 впоследствии merged в main после PASS обоих workflows.
- Первый Desktop/Mobile Visual Smoke прошёл основной путь, но упал после сброса дела: окно достижения из очереди universal-modal перекрыло #btn-open-cases (scripts/visual-smoke.mjs:576).
- Это не регрессия восстановления звонка; это нестабильность самого smoke-сценария при переходе из reset обратно к выбору дела.
- Добавлено ожидание waitForModalQueueToSettle(page) после reset и готовности caseListUI, прежде чем нажимать «Выбрать дело».
- Добавлен регрессионный тест EventController: dialogue:ended очищает snapshot перед quick-save; повторное событие безопасно; saveBlocked сохраняет защиту миграции.
- Тест повторного endCall выявил реальную неидемпотентность: повторный вызов отправлял второй call:ended. В CallInterface добавлен ранний выход, когда звонок уже полностью очищен.
- Последний CI на коммите adf237b: Quality checks и Visual Smoke ожидаются; не считать PR готовым до их результата.
- Не сливать PR #159 до зелёных обоих workflows.
- После этого продолжить E2E признания Кейна и отдельную проверку очистки снимка после штатного завершения звонка.

---

## 2026-11-22: защита от повторной записи после завершения диалога

- При проверке идемпотентности обнаружено: EventController очищал dialogueData и вызывал quickSave даже если первый dialogue:ended уже очистил snapshot.
- Исправлено: обработчик теперь сразу выходит, если активного dialogueData нет; повторное событие не создаёт одинаковую пустую запись.
- Регрессионный тест обновлён: после первого события quickSave ровно один раз; дубликат не увеличивает счётчик; saveBlocked по-прежнему блокирует запись.
- CI будет перезапущен на новом head PR #159; Visual Smoke должен быть зелёным на том же SHA, прежде чем PR можно вливать.

---

# Ghost Signal — handoff

## 2026-11-22: исправление порядка восстановления активного звонка

- PR #157 Visual Smoke завершился FAIL: после reload восстановленный call-modal открывался поверх главного меню и перехватывал клик по «Продолжить».
- Причина: App восстанавливал звонок во время bootstrap, до того как игрок возобновил расследование.
- Исправление: App теперь хранит отдельный метод restoreInterruptedDialogue(caseId); CaseController вызывает его только после перехода на screen-case-active и восстановления активного дела.
- При запуске нового прохождения старый dialogueData очищается, чтобы разговор из предыдущего run не переносился.
- Браузерный smoke дополнен проверками: call-modal скрыт в главном меню и становится видимым только после Continue.
- Добавлены тесты CaseController на порядок восстановления и очистку снимка при новом run.
- PR #158 параллельно добавляет round-trip тест реальных узлов признания Кейна; его CI ожидается.
- Следующий шаг: проверить Quality checks и Desktop/Mobile Visual Smoke для исправленного PR #157; затем продолжить реальный E2E-маршрут признания Кейна и проверить очистку/идемпотентность последствий.

---

# Ghost Signal — handoff

## 2026-11-22: регрессия восстановления допроса Кейна

- PR #157 остаётся открытым: Quality checks PASS; Visual Smoke job screenshots всё ещё выполняет шаг Capture interactive screens. Не считать browser acceptance завершённой, пока job не даст итоговый conclusion.
- Создан отдельный тест реального dialogue-rival-full: round-trip сохранения/восстановления для восьми ключевых узлов цепочки признания Кейна.
- Тест проверяет неизменность authored answers и transcript, а также отсутствие повторных time/memory/insight side effects при восстановлении formal_confession.
- Следующий шаг: проверить CI нового теста, затем добавить/выполнить браузерный маршрут с реальными условиями улик, Томасом и перезагрузкой между ответами. Проверить очистку снимка после завершения звонка и идемпотентность последствий.
- Не сливать в main без зелёных Quality checks и Visual Smoke; не начинать новые крупные механики до 1.0.

---

# Ghost Signal — handoff

## 2026-11-21: PR #147 — браузерная идеальная концовка дела №1

- PR #147 слит в `main` squash-коммитом `1cdf8c5555203ef714385d32dc05858012b96cb6`.
- Quality checks PASS: **572/572 теста**; JavaScript syntax и game-data validation PASS.
- Visual Smoke PASS на desktop 1440×900 и mobile 390×844. Проверяется восстановление сохранения первого дела, получение недостающих улик и озарений, осмотр дневника из инвентаря, настоящий звонок/диалог с Мэри, полное признание, раскрытие местонахождения Блэквуда, дедукция и идеальная концовка. Затем проверяются сброс текущего дела, запуск второго расследования и сохранение/восстановление его доказательств.
- Найденный дефект исправлен: `InventoryUI._showItemDetails` теперь применяет авторский `interactions.examine.givesInsight` через `inventory.addInsight`. Три регрессионных теста проверяют выдачу, отсутствие дубликатов и отсутствие ложных озарений.
- PR #145 и #146 ранее закрыли сквозную проверку ключевых доказательств и три исхода дела №2; их результаты сохранены в журнале ниже.
- **Следующий приоритет:** проверить частичный и неудачный исходы дела №1 через реальный UI; расширить браузерное прохождение дела №2 на три исхода, включая последствия обещаний/репутации; проверить повторные прохождения и сохранения. Затем — ручная приёмка обоих дел и UX/арт-аудит. Третье дело и новые крупные механики до релиза 1.0 не начинать.

---

## 2026-11-21: сквозной маршрут идеальной концовки дела №1

- PR #145 слит squash-коммитом `52388b045f32154ac08ae29ae0fd242dd635f360`: браузерный UI проверяет аптечную запись, фотографию, отказ без независимого подтверждения, материалы Лоры, успешную дедукцию; Quality checks **564/564 PASS**, Visual Smoke PASS desktop/mobile.
- PR #146 слит squash-коммитом `b10ccd9e8f6259442262c3573d5aa88d4f6b9589`: три исхода дела №2 проверены через настоящий `AlternateEndings`; Quality checks **569/569 PASS**, Visual Smoke PASS desktop/mobile.
- PR #147 открыт: браузерный маршрут первого дела собирает `sedative_clue` и `torn_photo`, проходит звонок Мэри через настоящий call/dialogue UI, получает `mary_full_confession`, `chain_trick_confirmed` и `blackwood_location_revealed`, затем выполняет дедукцию.
- Во время подготовки маршрута найден дефект: `InventoryUI._showItemDetails` показывал текст улики, но не применял `interactions.examine.givesInsight`. Исправлено: при осмотре предмета в инвентаре вызывается `inventory.addInsight`; добавлены три теста на выдачу, дедупликацию и отсутствие ложных озарений.
- Quality checks PR #147: **567/567 PASS** на merge-base до интеграции PR #146; Visual Smoke на desktop/mobile выполняется. После завершения smoke проверить повторный CI на актуальной базе.
- **Следующий приоритет:** довести сквозной маршрут дела №1 до подтверждённой идеальной концовки, затем проверить частичный и неудачный исходы в реальном UI и повторные прохождения. После этого — UX/арт-аудит и финальная приёмка 1.0. Третье дело не начинать.

---

## 2026-11-21: контекст провала расследования и релизная проверка

- PR #144 слит в `main` squash-коммитом `39621d2461252e7e36c032f98b2f43a17c703d2d`.
- Исправлена передача данных в `case:failed`: `ReputationSystem.caseFailed` получает разрешённый объект дела с `id` и `title`, а не исходный event payload `{ caseId }`.
- Регрессионный тест проверяет передачу канонического объекта и то, что повторное событие провала не запускает повторную обработку.
- Quality checks PASS: **564/564 теста**; синтаксис JavaScript и проверка игровых данных PASS.
- Visual Smoke PASS на desktop (1440×900) и mobile (390×844). Браузерный сценарий проверил запуск дела, сбор улик, получение ордера, объекты квартиры, сохранение/перезагрузку, сброс текущего дела и возобновление дела №2.
- Дублирующий PR #143 закрыт без слияния; единственный интегрированный фикс — PR #144.
- **Следующий приоритет по `docs/REFACTORING_ROADMAP.md`:** покрыть оставшиеся критические переходы дела №2 и отдельно пройти непрерывный маршрут дела №1. После этого — художественный/UX-аудит, реконструкция преступления, контекстные допросы, декомпозиция `app.js` и финальная приёмка 1.0.
- Третье дело и крупные новые механики не начинать до приёмки двух текущих расследований.

---

## 2026-11-21: бонус концовки и контекст проваленного дела

- PR #142 слит squash-коммитом `e2ba831e514efc1dd7ca44b58b87e2d006af572f`. Quality checks PASS и Visual smoke PASS. Репутация получает выбранный бонус концовки ровно один раз; legacy-вызов сохраняет +15.
- Аудит `case:failed` выявил дефект: `EventController` передавал в `ReputationSystem.caseFailed` только событие `{ caseId }`, хотя система читает `caseData.title`. В журнале репутации провал мог сохраняться с неопределённым названием дела.
- PR #143 открыт: передаём уже разрешённый `caseData` и усиливаем тест, проверяя `id` и `title` в обработчике. Gameplay-правила и значения репутации не меняются.
- NPC promises: уже существуют тесты на выполнение/нарушение, закрытие обещаний при исходе дела, сохранение между делами и применение последствий для witness/resident reputation. Следующий аудит — проверить эти связи в event flow и повторных callbacks.
- **Текущий `main`:** `e2ba831e514efc1dd7ca44b58b87e2d006af572f`.
- **Следующий шаг:** завершить PR #143 (Quality + Visual smoke), затем проверить провал и promise consequences end-to-end, включая отсутствие двойного изменения репутации и сохранение после reload.

## 2026-11-21: история прохождений и достижения за концовки

- PR #140 слит squash-коммитом `8c7190962fabcf109c25abcfe320bc58007a3f3e`. Quality checks PASS и Visual smoke PASS.
- Проверено: неудачный run не считается раскрытым делом; повторный callback с тем же runId не дублирует запись; смешанная история failed/solved переживает JSON save/load; повторное прохождение сохраняет разные endingId, при этом уникальное число раскрытых дел остаётся равным одному.
- PR #141 открыт: тесты AchievementSystem проверяют `first_ending`, `two_endings`, исключение failed и одинаковых концовок из подсчёта, а также сохранение записей достижений и идемпотентность после load.
- **Текущий `main`:** `8c7190962fabcf109c25abcfe320bc58007a3f3e`.
- **Следующий шаг:** завершить PR #141. Затем проверить связь конкретных концовок с газетными публикациями и последствиями репутации, не меняя написанные исходы. После этого — сквозное повторное прохождение дела №1 и финальный аудит дела №2.

## 2026-11-21: все исходы дела №1 и история повторных прохождений

- PR #138 слит в `main`: закреплены два независимых требования идеальной концовки — `mary_full_confession` и `blackwood_location_revealed`.
- PR #139 слит squash-коммитом `3464a2d0d0baa4b1d1f15de37c7ca517b31be74e`. Quality checks PASS и Visual smoke PASS. Проверен настоящий `AlternateEndings`: идеальная, частичная и неудачная концовки; признание без найденного местонахождения не даёт идеальную концовку.
- PR #140 открыт: добавлены тесты `ProgressTracker` для неудачных прохождений, идемпотентности по стабильному `runId`, сохранения смешанной истории и повторного прохождения с разными концовками.
- Первый CI PR #140 выявил неточности самих тестов (cross-realm массивы из VM, повторный вызов без явного стабильного runId, `undefined` в старых failed records). Тесты скорректированы; новый Quality checks и Visual smoke выполняются.
- **Текущий `main`:** `3464a2d0d0baa4b1d1f15de37c7ca517b31be74e`.
- **Следующий шаг:** завершить PR #140 без изменения runtime-логики, если проверки подтвердят контракт текущего `ProgressTracker`; затем проверить, как повторное прохождение и разные газетные отчёты отражаются в UI/достижениях.

## 2026-11-21: квартира полностью проверена, условия идеальной концовки

- PR #137 слит в `main` squash-коммитом `6ccca4529ccaaf276137c0816e410d6b2bc36db0`. Quality checks PASS и Visual smoke PASS на desktop/mobile. Проверены осмотр стола Виктории, книжного шкафа, запертого сейфа и фоторамки; ранее найденные фотографии и озарение сохраняются.
- Домашний сейф оставлен закрытым: в текущем сценарии нет подтверждённого источника его ключа/кода. Не связывать его с ключом из гостиничного номера и не добавлять произвольную награду.
- PR #138 открыт: регрессионный тест фиксирует условие идеальной концовки — признание Мэри (`mary_full_confession`) плюс отдельное указание места Блэквуда (`blackwood_location_revealed`). Проверяет, что после признания доступен прямой вопрос о местонахождении.
- **Текущий `main`:** `6ccca4529ccaaf276137c0816e410d6b2bc36db0`.
- **Следующий шаг:** дождаться Quality checks и Visual smoke PR #138. Затем продолжить сквозной аудит дела №1 — проверить путь от сбора улик и допроса Мэри до идеальной/частичной/неудачной концовок, не меняя условия ради теста. После этого закрывать критические пробелы второго дела.

## 2026-11-21: интерактивный аудит оставшихся объектов квартиры

- В `main` добавлена структурная регрессия: каждый объект из `victim_apartment.defaultItems` должен существовать в данных дела и иметь действие осмотра.
- PR #137 открыт: расширяет desktop/mobile Visual smoke — реальный осмотр книжного шкафа, запертого сейфа и фоторамки; после осмотра проверяется сохранность уже полученных фотографий и озарения Виктории.
- Quality checks для PR #137: PASS. Visual smoke: выполняется; до подтверждения не сливать.
- Текущий `main`: `727788e747836e97754f6c3255d2510c1c5fdb97`.
- Следующий шаг после smoke: решить на основе логики дела, должен ли домашний сейф иметь доступный источник ключа/кода или остаться необязательным закрытым объектом. Не добавлять случайную награду и не превращать мотив Виктории в доказательство её виновности.

## 2026-11-21: квартира Блэквуда и сохранение скрытых объектов

- PR #135 слит в `main` squash-коммитом `67539ae01ed13e320c4b2f9220a23ebc8de0b9ff`. Сквозной desktop/mobile сценарий проходит получение ордера, вход в квартиру через карту, осмотр стола Виктории, получение `detective_photos` и `wife_hired_detective`, затем проверяет сохранение после reload.
- PR #136 слит в `main` squash-коммитом `8bbe67b09f22d0d55fd00e3cfee61e6260f09dca`. Quality checks PASS и Visual smoke PASS на desktop/mobile.
- PR #136 добавляет расследовательское состояние `revealedObjectsByLocation`: осмотр зеркала раскрывает сейф в номере 304; открытые объекты сохраняются, восстанавливаются при обычной загрузке App и очищаются при начале нового дела.
- Browser smoke проходит путь «шкаф → ключ → зеркало → сейф → дневник», выдачу ордера через реальный диалог, посещение квартиры и дополнительные проверки UI.
- **Следующий шаг:** продолжить аудит квартиры Блэквуда: проверить все объекты `wife_desk`, `bookshelf`, `safe`, `photo_frame` на осмысленные взаимодействия и связность с уликами/гипотезами. Не добавлять новую механику и не выдавать мотив за доказательство виновности. Затем расширить desktop/mobile smoke на оставшиеся объекты и обновить roadmap.

## 2026-11-21: браузерный сбор трёх улик дела №1

- PR #134 слит в `main` squash-коммитом `8f74d3341f4ff80020e68ef3b554d96b24c4e579`.
- Quality checks PASS; Visual smoke PASS на desktop и mobile.
- Сценарий проверяет получение `guest_book`, `hidden_note`, `wire_fragment` и озарений `missing_page`, `chain_trick`.
- Автономный входящий звонок не отключается: тест завершает его штатной кнопкой интерфейса, чтобы последующие проверки вкладок не блокировались модалкой.
- PR #135 открыт: Playwright проходит реальный автоматический звонок сержанта после третьей улики, выбирает ветку запроса ордера, проверяет `search_warrant`, ожидает открытия квартиры по часам игры и входит туда через карту города. Осмотр стола должен выдать `detective_photos` и `wife_hired_detective`; сохранение проверяется после reload.
- Следующий шаг после CI: при успешном PR #135 продолжить реальные объекты квартиры и проверить сейф/документы; при падении сначала устранить подтверждённую причину в игровом маршруте или smoke-сценарии, не ослабляя условия.

## 2026-11-21: достижимость закрытых локаций первого расследования

- PR #133 слит в `main` squash-коммитом `d80b025f16d76ca4b175e105155aa63d376190ca`.
- Quality checks PASS: **541/541** тестов; Visual smoke PASS.
- Тестовая модель учитывает ночные предметы `nightOnlyItems`, поэтому путь через ночной чемодан в переулке не выпадает из графа достижимости.
- Проверяются закрытые локации, их `requiresItem`, наличие источника предмета в доступной сцене или достижимом диалоге, а также цепочка «переулок → чемодан → билет → вокзал».
- В том же тесте проверено, что дело №1 предоставляет не менее трёх различных собираемых улик, а стартовая ветка сержанта открывает запрос ордера при `evidence_count:3` и выдаёт `search_warrant`.
- Следующий приоритет: добавить автоматизированный браузерный сценарий непрерывного расследования дела №1. Проверять фактические действия игрока (осмотр, появление и сбор предметов, смену локаций, сохранение/перезагрузку), а не только статический граф данных.

## 2026-11-21: достижимость запроса судебного ордера во втором деле

- PR #132 слит в `main` squash-коммитом `303d0d36514c4ce966612adc2d4699de98b48c44`.
- Quality checks PASS и Visual smoke PASS (desktop/mobile).
- Тест теперь подтверждает минимум три разные доступные собираемые улики, точное условие `evidence_count:3` у стартового ответа сержанта, переход к проверке и выдачу `search_warrant`. Это проверка достижимости порога и диалоговой цепочки, не полная приёмка всех путей расследования.
- Следующая работа: PR #133 проверяет закрытые локации дела №1. Модель достижимости дополнена учётом `nightOnlyItems`; проверяются реальные источники предметов-разблокировщиков и цепочка ночной чемодан → билет → вокзал.
- После этого продолжить реальный браузерный маршрут дела №1: обязательные улики, ночные переходы, получение ордера, закрытая квартира, дедукция и сохранение/загрузка.

## 2026-11-21: корректный подсчёт собранных улик для ордера

- PR #131 «Исправить подсчёт улик для судебного ордера» слит в `main` squash-коммитом `6f37bef7729600a986913559140a7c19b527094c`.
- Quality checks PASS; Visual smoke PASS (desktop и mobile).
- `evidence_count:N` теперь считает уникальные собранные предметы, зарегистрированные как улики, из полного инвентаря. Перенос улики на доску больше не уменьшает счётчик; инструменты и повторные ID не учитываются.
- Формулировка сержанта изменена с «независимых» на «разные» улики: текущая механика проверяет разные предметы, а не независимость источников.
- Добавлены регрессионные тесты на перенос улик на доску, инструменты, дубликаты, некорректные пороги и legacy-fixture.
- Следующий шаг: усилить проверку достижимости судебного ордера в деле №2 так, чтобы тест подтверждал не только существование узла, но и выполнимость его условия тремя доступными предметами-уликами. Затем продолжить критические переходы дела №2 и непрерывный маршрут дела №1.
- Не считать Visual smoke полной приёмкой расследований: он проверяет интерфейс, сохранение/загрузку и выбранные реальные взаимодействия, но не все ветви и концовки.

## 2026-11-21: автоматические проверки доказательств и ордера дела №2

- PR #129 «Проверить реальные улики второго расследования в браузере» слит в `main` squash-коммитом `06e550a216ce481a12003aca5d898f93da6c90a2`. Quality checks PASS и Visual smoke PASS. Playwright проходит сбор опрокинутого стакана, пузырька с ядом, озарения о цианиде, красного шарфа и озарения о владельце; после полной перезагрузки предметы и озарения восстанавливаются.
- PR #130 «Проверить достижимость доказательств и ордера во втором деле» слит в `main` squash-коммитом `ddc7c4073f7dc9b2ba62a2da562a639a61b7f9c1`. Quality checks PASS и Visual smoke PASS.
- Новый `tests/case-002-investigation-reachability.test.mjs` проверяет доступность обязательных материалов обвинения, источники аптечной записи и фотографии, достижимость независимого corroboration-узла Лоры и получение ордера через достижимый узел сержанта.
- Дорожная карта обновлена в `docs/REFACTORING_ROADMAP.md`. Следующий приоритет: расширить проверку оставшихся критических переходов дела №2 и покрыть непрерывный маршрут дела №1. Автоматические smoke не считать полной ручной приёмкой.
- Третье дело и новые крупные механики не начинать до завершения двух текущих дел и приёмки 1.0.

# Ghost Signal — handoff

## 2026-11-21: интеграция безопасных миграций и подготовка релизного плана 1.0

- PR #128 «Заложить безопасные миграции сохранений для расширений после 1.0» слит в `main` squash-коммитом `376c6e2e1cbdb1ac14b0f6a07644cf5bea3e2d7b`.
- На HEAD PR `308a177f6dc7229254dbba5037604ad96dd18da0`: Quality checks PASS, **532/532 теста**, синтаксис и валидация игровых данных PASS; Visual smoke PASS. Проверки завершились до слияния.
- В main теперь находятся: schemaVersion и последовательные миграции; backup/restore для legacy-сохранений; защита от downgrade и неподдерживаемых схем; история прохождений, архив дел и концовок; достижения; shared NPC/dialogue registry; case-scoped диалоги и разблокировки; безопасная локальная запись перед облачной синхронизацией.
- Дорожная карта обновлена в `docs/REFACTORING_ROADMAP.md`. Следующий приоритет — полное прохождение двух существующих дел в реальном интерфейсе до всех концовок. Затем художественный/UX-аудит, реконструкция преступления и контекстные допросы.
- Третье дело и новые крупные механики запрещены до завершения приёмки версии 1.0. Не считать автоматический smoke заменой ручного прохождения.

## 2026-11-14: надёжный перезапуск текущего расследования

- PR #9 (полный снимок при возобновлении дела) прошёл CI и слит в `main` squash-коммитом `ebefb8d425131cf6e2f585003868640ccc184f8b`.
- Кнопка «Дело заново» теперь вызывает `App._resetCurrentCase()`: очищает сохранения текущего прохождения (инвентарь, доска, заметки, данные дела, локация, NPC-состояние, цепочки улик, засада, допрос), сбрасывает данные слухов/отношений/памяти для текущего дела и сохраняет оставшиеся данные других дел.
- Глобальная статистика, завершённые дела и долговременные NPC-профили остаются. Важно: глобальное доверие персонажей сохраняется как долгосрочное последствие; «Дело заново» не является сбросом всей игры.
- Вызов `eventController.dispose()` перед сохранением и `location.reload()` не даёт обработчику `pagehide` перезаписать сброшенный прогресс старыми объектами. Перезагрузка устраняет устаревшие ссылки из UI/диалогов, существовавшие при частичной пересборке объектов.
- Два теста покрывают изоляцию сбрасываемого дела, сохранение чужого прогресса, порядок dispose/save/reload и отказ от пустого сброса. Локально `npm run build`: **236/236**, синтаксис 106 JS, 2 дела валидны. Реальный браузерный E2E ещё необходим.

## 2026-11-14: согласованное сохранение при выборе и продолжении дела

- PR #8 (pagehide autosave) прошёл Quality checks и слит в `main` squash-коммитом `b0241ae3db27ed41b24d7afe6b223b2d860adad3`.
- `CaseController.loadCase`: после успешного открытия или возобновления дела выполняется `_quickSave()` полного снимка вместо `_saveProgress()` неполного прогресса. Это устраняет окно до следующего таймера, когда активное дело уже выбрано, но данные доски/инвентаря/памяти NPC могли оставаться от предыдущего снимка.
- Добавлен регрессионный тест, фиксирующий единый снимок `activeCase` и данных доски; прежние тесты запуска/возобновления продолжают проходить. Локально **234/234**, синтаксис 106 JS, валидация двух дел. Браузерный E2E всё ещё ожидается.

## 2026-11-14: сохранение при закрытии вкладки

- PR #7 (свежий снимок перед cloud sync) прошёл Quality checks и слит в `main` squash-коммитом `9234f8fc26435399ad14b8103afde494c26ec4f5`.
- `EventController` добавляет обработчик `window.pagehide`: перед закрытием/навигацией выполняет полный `_quickSave()`, если прогресс инициализирован. Обработчик удаляется при `dispose()`, чтобы не копились подписки.
- Регрессионный тест покрывает закрытие вкладки, отсутствие состояния до старта и очистку обработчика. `npm run build`: **233/233 тестов**, 106 JS и оба дела валидны. Полноценный браузерный E2E остаётся открытым.

## 2026-11-14: согласованное сохранение подсказок и облачной синхронизации

- PR #6 (HTML bootstrap integrity) прошёл Quality checks и слит в `main` squash-коммитом `fd6d8f5f035b04f949d1aa4e271c9ff850ecbf78`.
- `EventController`: перед отправкой в облако теперь формируется свежий полный снимок через `_quickSave()`. Неавторизованный пользователь и неуспешное сохранение не запускают синхронизацию; предотвращается отправка устаревшей памяти NPC/доски расследования между таймерами.
- `NavigationController`: использование подсказки вызывает полный `_quickSave()` вместо записи только `progressTracker`, чтобы репутация и состояние систем сохранялись согласованно.
- Регрессионные тесты проверяют свежесть облачного снимка, пропуск синхронизации при ошибке и немедленное сохранение после подсказки. Локально `npm run build`: **232/232**, 106 JS, два дела валидны. E2E в реальном браузере по-прежнему не проведён.

## 2026-11-14: проверка целостности браузерного запуска

- PR #5 прошёл GitHub Quality checks и слит в `main` squash-коммитом `c7ddf7bdea0ab60908a9230b0983feb5ab0248de`.
- Добавлен `tests/html-bootstrap.test.mjs`: проверяет существование локальных ресурсов из `index.html`, запрет выхода путей за пределы проекта, отсутствие повторной загрузки JS, порядок загрузки данных/контроллеров/App, уникальность ID и наличие кнопок главного меню.
- Локально `npm run build`: **230/230 тестов**, 106 JS-файлов, данные двух дел валидны. Полноценный визуальный браузерный прогон всё ещё нужен: запуск Chromium здесь блокируется операционной средой (`socket() failed: Operation not permitted`). Проверки HTML не заменяют пользовательский E2E-тест.
- Следующий шаг: после GitHub CI слить PR с проверками и выполнить E2E на доступном браузерном runner либо вручную проверить «Открыть дела → выбрать расследование → доска → сохранить/продолжить».

## 2026-11-14: прямой переход из задач к проверке источника

- PR #4 успешно прошёл GitHub Quality checks и слит в `main` squash-коммитом `040a7e7016f466ae080f476493228fbd4df19312`.
- Для активных/ожидающих проверок `sourceInquiries`, созданных игроком, журнал показывает кнопку «К ПРОВЕРКЕ»; она разворачивает инструмент гипотез и переводит прокрутку/фокус на соответствующую карточку. Завершённые или несуществующие проверки не получают такую кнопку.
- `BoardUI._focusSourceInquiry` проверяет существование активной проверки и её гипотезы; переход не подменяет игровой статус, не делает выводов и не открывает чужие дела. Улучшена доступность клавиатуры и видимый фокус.
- Два UI-модельных теста (безопасное экранирование и переход/фокус). **226/226 тестов**, 106 JS, валидация двух дел. Нужна ручная проверка браузера.

## 2026-11-14: проверки происхождения слухов видны в журнале задач

- PR #3 успешно прошёл GitHub Quality checks и слит в `main` squash-коммитом `2856e46a0b50f84bb90ac8eced4af4f3596c0218`.
- `InvestigationBoard.getInvestigationChecklist` показывает открытые игроком проверки источников: без зацепок — `pending`, с добавленным показанием/уликой — `available`, после записи вывода — `checked`. Формулировки осторожные и не превращают гипотезы в доказанную истину.
- Источники только из уже созданных игроком `sourceInquiries`; чужие скрытые слухи не раскрываются. Существующий UI экранирует пользовательские заголовки и сворачивает выполненные задачи.
- Тест проверяет статусы, сохранение/загрузку, смену дела и отсутствие ложного раскрытия. Локально **224/224 теста**, синтаксис 106 JS, 2 дела валидированы. Ручной UI-прогон необходим.

## 2026-11-14: Томас один раз рассказывает о поддержке Джо

- PR #2 (`fromRumorAgeMinutesAtLeast`) успешно прошёл GitHub Quality checks и слит в `main` squash-коммитом `36771f3d26cd5e221bc67af03a02cf4cef7b87d5`.
- Во втором деле у Томаса добавлена однократная вводная реплика `joe_after_lora_support_opening`, доступная только после того, как он действительно получил автономную поддержку `joe-reassures-thomas-after-lora-update`. Критичные вступления о неразрешённом обвинении и принятом извинении имеют приоритет.
- Диалог объясняет, что Лора пока не нашла независимых доказательств, и не объявляет обвинение автоматически ложным. После первого посещения реплика не перехватывает каждую новую беседу.
- Валидатор поддерживает точную составную проверку `all:npc_action_received:<rule>&not:has_visited_node:<node>` и сверяет адресата действия. Локально **223/223 теста**, 106 JS, валидация двух расследований. Нужен ручной прогон.

## 2026-11-14: задержка реакции NPC отсчитывается от получения слуха

- После слияния PR #1 (squash `65c6d9ea898cbc72991996ccb1d310b472bc1dac`) новая работа начинается от `main` в отдельной ветке.
- `NPCRelationshipService` поддерживает необязательное правило `fromRumorAgeMinutesAtLeast`: действие не происходит, пока инициатор не получит слух и с момента получения не пройдёт нужное игровое время. Если отметки игрового времени нет, действие с таким правилом не срабатывает; остальные старые правила не затронуты.
- Для `joe-reassures-thomas-after-threat` во втором деле введено ожидание 30 игровых минут после получения сообщения об угрозе Томасу; это не зависит от того, сколько времени уже прошло с начала дела.
- Регрессионный тест моделирует поздно пришедший слух, отсутствие мгновенной реакции и однократное действие после ожидания. Локально **222/222 теста**, 106 JS и 2 дела валидированы; ручной игровой прогон ещё нужен.

## 2026-11-14: NPC отвечает на адресованное ему сообщение своим поступком

- В `NPCRelationshipService` добавлены `requiresReceivedActionId` и `requiresReceivedActionAgeMinutes`: вторичное самостоятельное действие возможно только если **сам действующий NPC** был адресатом уже состоявшегося события, и прошло нужное игровое время. Чужие приватные контакты не запускают реакцию.
- Во втором деле после сообщения Лоры `lora-updates-joe-after-thomas-check` Джо спустя минимум 30 минут и при встрече с Томасом может самостоятельно поддержать его (`joe-reassures-thomas-after-lora-update`), чуть улучшить доверие и готовность говорить. Это поддержка, а не доказательство ложности обвинения.
- Тест проверяет задержку, ограничение адресатом, отсутствие реакции постороннего, сохранение и загрузку. **221/221 тестов**, синтаксис 106 JS, валидация 2 дел. Ручной прогон ещё нужен; работа в PR #1, `main` не менять.

## 2026-11-14: Лора сообщает Джо результат независимой проверки

- В деле №2 после `lora-checks-thomas-accusation` и исхода `no_independent_evidence` Лора спустя минимум 30 игровых минут самостоятельно отправляет Джо сообщение `lora-updates-joe-after-thomas-check` (однократно). Источник слуха должен быть известен Лоре; действие не срабатывает до её проверки и не создаёт ложного подтверждения.
- В диалоге Джо появился скрытый до получения сообщения вопрос: Джо честно говорит, что подтверждений обвинения Томаса пока нет; это не объявляет гипотезу ложной. Условие `npc_action_received` проверяет личное получение события адресатом.
- Модельный тест скрытого/открытого ответа. Локально **220/220 тестов**, синтаксис 106 JS, данные 2 дел проходят. Нужен ручной игровой прогон; все изменения в PR #1, `main` не трогать.

## 2026-11-14: общие источники между гипотезами

- `InvestigationBoard.reviewHypothesisOverlaps` сопоставляет реальные прикреплённые улики и показания между **открытыми** версиями игрока; отклонённые гипотезы и личные допущения не включаются. Отмечаются разные оценки источника без объявления их доказанным противоречием.
- `BoardUI` показывает предупреждение и названия пересекающихся версий, экранирует пользовательские тексты. Повторное использование свидетельства не объявляется независимым подтверждением.
- Два модельных теста, в том числе сохранение/загрузка и HTML-безопасность. Локально **219/219 тестов**, синтаксис 106 JS, данные 2 дел проходят проверку. Ручной браузерный тест нужен. Работа продолжается в PR #1; `main` не менять.

## 2026-11-14: визуальные оценки аргументов гипотезы

- В каждой карточке гипотезы видны счётчики аргументов `за`, `против`, `проверить`; строки привязанных улик/показаний получают отличающиеся боковые метки. Цвет отражает выбранную игроком позицию (`stance`), не мнение системы об истинности доказательства.
- Предупреждения о пересмотренных или недоступных показаниях сохранены; исходная модель гипотез и сериализация не изменились.
- Добавлен UI-модельный тест всех трёх категорий, отображения текстов и безопасного экранирования. **217/217 тестов**, 106 JS, валидация 2 расследований. Ручная визуальная проверка по-прежнему необходима; `main` не менять.

## 2026-11-14: честная визуализация схемы улик

- На доске отображаются «Размещено улик: X из Y» и «Соседних пар: N», которые пересчитываются по реально заполненным слотам и статической схеме связей. Это счётчик компоновки, а не доказательств связи между фактами.
- Добавлена подпись легенды и доступная метка к SVG: линии не подтверждают истинность версии; игрок должен проверять выводы через гипотезы и показания. Сохранилась исходная схема и логика дедукции.
- Модельный тест проверяет смену счётчиков при освобождении слота и отсутствие ложной формулировки о доказанности. Локально **216/216 тестов**, проверены 106 JS и данные 2 дел. Ручной браузерный прогон остаётся открытым; `main` не изменять.

## 2026-11-14: размещение улик кликом и с клавиатуры

- Пул улик в `BoardUI` использует интерактивные кнопки (`aria-pressed`); выбор кликом выделяет предмет и показывает понятную подсказку. Следующий клик по слоту размещает выбранную улику. Слоты доступны с клавиатуры (`Enter`/пробел), есть метки для скринридера. Drag & Drop остаётся доступен.
- `_placeSelectedEvidence` повторно проверяет доступность предмета и сбрасывает выбор до мутации доски, чтобы повторные события/перерисовка не приводили к двойному размещению.
- Добавлены стили фокуса и выделения, модельный тест выбора/размещения и защиты от выбора отсутствующего предмета. Локально **215/215 тестов**, 106 JS и валидация 2 дел. Ручной браузерный тест взаимодействия ещё нужен; `main` не изменять.

## 2026-11-14: компактный журнал зацепок

- `BoardUI._renderInvestigationChecklist` выводит активные зацепки отдельно от проверенных; выполненные направления собраны в сворачиваемое `<details>`, активные снабжены счётчиком. Состояние `pending` отличается от доступного действия. Если зацепок пока нет, журнал даёт нейтральную подсказку без сюжетных спойлеров.
- Вывод текста зацепок проходит через `_escapeHTML`; добавлен UI-модельный тест для сортировки блоков, свёрнутых завершённых зацепок и небезопасного HTML.
- Локально **214/214 тестов**, проверены 106 JS и данные 2 дел. Ручной визуальный прогон необходим; `main` не изменять без отдельного разрешения.

## 2026-11-14: журнал показывает автономную проверку Лоры без спойлеров

- `InvestigationBoard.getInvestigationChecklist` теперь принимает только известные игроку флаги `loraReportKnown`, `loraVerificationOutcome`, `loraVerificationDiscussed`: выводит зацепку Лоры со статусом `pending`, `available` или `checked`. Если игрок не говорил с Лорой об исходном сообщении, скрытое действие не раскрывается через журнал.
- `BoardUI` подключена к `NPCRelationshipService`, слушает `npc:relationship_changed` и отображает статусы зацепок; `app.js` передаёт ей существующий сервис. Диалог Лоры оставляет за результатом статус «без независимого подтверждения».
- Тест проверяет отсутствие утечки неизвестного действия, переходы статусов и изоляцию дел. **213/213 тестов**, синтаксис 106 JS и валидация двух расследований. Ручная визуальная проверка браузера остаётся открытой; `main` не менять.

## 2026-11-14: автономная проверка Лорой сообщения о Томасе

- В данных дела №2 добавлены связь `lora-thomas-verification` и однократное автономное действие `lora-checks-thomas-accusation`: после реально полученного слуха об обвинении Томаса Лора связывается с ним по телефону и изучает сообщение без участия игрока.
- Действие использует существующие ограничения расписания NPC, проверку достоверности слуха (`fromRumorConfidenceAtLeast`) и `investigatesRumorId`. При отсутствии независимого подтверждения результат честно сохраняется как `no_independent_evidence`, а не как доказанный факт.
- У Лоры появилась реплика о результате отдельного разговора, доступная только после соответствующего исхода автономной проверки. Тест подтверждает скрытие до проверки и осторожную формулировку после неё.
- **212/212 тестов**, синтаксис 106 JS, валидация 2 дел. Ручной игровой прогон и новая GitHub CI-проверка нужны; `main` не изменять.

## 2026-11-14: Лора реагирует на переданный слух об обвинении Томаса

- В `dialogue-journalist` добавлен доступный только после реально полученного слуха `detective-accused-thomas-after-correction` вопрос и узел `lora_heard_unfounded_accusation`. Лора подчёркивает, что знает историю от Джо, не присутствовала при разговоре и намерена независимо проверить слова Томаса. Никакой автоматической верификации слуха или обвинения нет.
- Сквозной тест проводит обвинение Томаса через `NPCSocialNetwork`: сначала Лора не знает о нём, после доставки Джо ещё молчит, и только при дальнейшем распространении слуха появляется новый разговор.
- Локально **211/211 тестов**, синтаксис 106 JS, валидация 2 дел. Ручной браузерный прогон ещё нужен; `main` не менялась.

## 2026-11-14: поступки исправляют отношения и с Джо

- `recordVerifiedRestitution` поддерживает две независимые причины: проверенно ложное обвинение в текущем деле либо реальный вред из прежнего дела (`priorMemoryTag`). Возмещение всё так же однократное (+4 доверия, +5 сотрудничества) и не стирает неприятные воспоминания.
- Узел `joe_after_protection_verified_opening` учитывает подтверждённое Томасом укрытие семьи (`thomas_family_protected`) только если Джо действительно помнит угрозы из предыдущего расследования. Самостоятельная помощь других NPC без доказанного результата не становится автоматическим «искуплением» детектива.
- Тест проверяет отсутствие бонуса без старой ошибки, частичное восстановление после старой угрозы, защиту от повторов и сохранение после перезагрузки. **210/210 тестов**, 106 JS, валидация 2 дел. Ручной браузерный прогон ещё необходим; `main` не затронута.

## 2026-11-14: ограниченное восстановление доверия через проверенное действие

- Добавлен `NPCMemoryService.recordVerifiedRestitution`: допускает однократное частичное восстановление доверия (+4) и сотрудничества (+5) только после установленного ложного обвинения. Идентификаторы возмещения сохраняются вместе с NPC-памятью и предотвращают фарм при повторных диалогах/загрузках. Статус ложного обвинения остаётся `false`; событие фиксируется и в долговременной памяти.
- Узел подтверждения фактической защиты семьи Томаса `family_safety_confirmed` использует декларативный `verifiedRestitution` только при подтверждённом озарении `thomas_family_protected` и ранее ложном обвинении `thomas-lied-about-poisoning`. Простое извинение не запускает возмещение.
- Тест покрывает неподтверждённую безопасность, доказанную помощь, повторные попытки, сохранение/загрузку и неизменный статус обвинения. **209/209 тестов**, 106 JS, валидация 2 дел. Браузерная проверка остаётся необходимой; `main` не изменять.

## 2026-11-14: память о прошлом деле без ложных воспоминаний

- `NPCMemoryService.hasLongTermMemoryTagFromPriorCase` проверяет тег только в записях с известным `caseId`, отличным от текущего. Неизвестный источник legacy-записей не считается доказательством события из прошлого дела.
- Новый диалоговый предикат `prior_case_memory:<tag>`; воспоминания Джо об угрозах и добром обращении в предыдущем расследовании используют именно его. Общий `long_term_memory:<tag>` сохранён для остальных игровых ситуаций.
- Проверены события в текущем и прошлом деле, реальный диалог Джо и восстановление сохранения. Локально **208/208 тестов**, синтаксис 106 JS и валидация двух дел. Ручной браузерный прогон ещё не завершён; `main` не затронута.

## 2026-11-14: этическая оценка развязки

- `AlternateEndings` сохраняет юридическую развязку (`id`, выбранный по доказательствам/озарению), но больше не называет раскрытие «идеальным», если по социальной памяти дела есть нарушенные обещания, ложные или неснятые обвинения. Заголовок становится «⚖️ РАСКРЫТО С ПОСЛЕДСТВИЯМИ», `outcomeQuality: compromised`; сюжетные последствия по-прежнему перечислены в тексте.
- Не изменяются обвиняемый, условие доказанности, разблокировки и репутационные награды. Наличие множества улик без подтверждающего озарения не даёт идеальной концовки.
- Добавлены тесты чистого решения, ложного обвинения, висящего обвинения, нарушенного обещания, высокого числа улик без признания и недостатка улик. Локально **207/207 тестов**, проверены 106 JS и данные обоих дел. Ручная проверка интерфейса остаётся открытой; `main` не менять без разрешения.

## 2026-11-14: сквозная проверка телефонной зацепки Томаса

- Добавлен интеграционный сценарий `tests/dialogue-memory.test.mjs`: настоящее состояние `DialogueEngine`, `NPCMemoryService` и `InvestigationBoard` связывается в одном тесте. Без документа задача скрыта, после обнаружения документа и показаний появляется, после реплики `telephone_record_scope` помечается проверенной.
- Проверяется сериализация и восстановление обеих систем: журнал сохраняет статус вопроса, повторный вопрос исчезает из диалога, переключение на другое дело не переносит зацепку.
- Локально: проверка синтаксиса 106 JS, валидация 2 дел, **204/204 теста**. Ручной тест в браузере ещё нужен; `main` не трогать без отдельного разрешения.

## 2026-11-14: несколько активных зацепок в журнале

- CI для повторного вопроса Томасу прошёл: [Quality checks #1430](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43573516330) — успешно, 202/202 теста.
- Журнал следственных задач теперь показывает `nextActions[]` вместо только одного `nextAction` (старое поле сохранено для совместимости): отдельно по маршруту Кейна и документальному вопросу Томасу. Статусы `available` и `checked` имеют отдельное оформление.
- Телефонная зацепка доступна только в деле №2 при одновременно найденной карточке `telephone_exchange_slip` и действующем показании Томаса. До этого журнал не раскрывает её существование. После фактического посещения узла `telephone_record_scope` в памяти NPC зацепка отмечается проверенной; журнал рекомендует искать независимый источник о звонившем.
- Отсутствие документа, отсутствие показаний, переключение дел, одновременные зацепки Кейна/Томаса и статусы после заданного вопроса проверены модельными тестами.
- Локально: синтаксис 106 JS, валидация 2 дел, **203/203 теста**. Ручной браузерный прогон остаётся обязательным перед слиянием; `main` не изменять без разрешения владельца.

## 2026-11-14: повторный вопрос Томасу по телефонной карточке

- CI предыдущего этапа (заданный вопрос Кейну) прошёл: [Quality checks #1421](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43573206859), 201/201 тест.
- В деле №2 найденный предмет `telephone_exchange_slip` теперь открывает один спокойный уточняющий вопрос Томасу после первоначальных или пересмотренных показаний. Томас честно сообщает, что видел Кейна в баре, но не наблюдал будку и не знает личности звонившего; это **не** новая улика, признание или изменение claim.
- `NPCMemoryService` v11 добавляет `visitedNodeIds` с ключами `dialogueId:nodeId` отдельно от ограниченного последних 100 записей `dialogueHistory`. `hasVisitedNode()` определяет, был ли узел реально посещён; v10 и более старые сохранения мигрируют ключи из известных исторических записей.
- `DialogueEngine` поддерживает условие `has_visited_node:nodeId` (в том числе `not:`) для текущего собеседника и диалога. Вопрос Томасу доступен только при наличии настоящего документа и до первого использования.
- Тест проверяет недоступность до документа, открытие после, ответ без ложного insight, скрытие повторного варианта, сохранение/загрузку, изоляцию по делам и сохранение отметки даже после вытеснения старых записей из истории. Остальные тесты миграции обновлены на v11.
- Локально: 106 JS, данные 2 дел, **202/202 теста**. Ручной браузерный прогон необходим; PR #1 открыт, `main` не трогать без разрешения владельца.

## 2026-11-14: учёт уже заданного вопроса Кейну

- Последний CI журнала: [Quality checks #1411](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43572984290) — успешно, 201/201 тест.
- `InvestigationBoard.routeQuestions` теперь хранит `discussed`. При посещении настоящего диалогового узла `route_question_response` (Кейн) `DialogueEngine._recordNodeMemory` сообщает доске, что следственный вопрос действительно был задан; подготовка сама по себе не засчитывается.
- Проверка `hasPreparedRouteQuestion` возвращает только ожидающие вопросы; `hasDiscussedRouteQuestion` позволяет журналу и UI показывать «ВОПРОС КЕЙНУ ЗАДАН» и рекомендацию искать независимые подтверждения. Уже заданный вопрос не возвращается в доступные через новую сессию, если пара исходных алиби остаётся прежней.
- Миграция старых сохранений: прежние `routeQuestions` без поля discussed остаются подготовленными. Обсуждённый статус переживает сохранение/загрузку, но не создаёт автоматически улику, признание или озарение.
- Регрессионные проверки проверяют переход состояния на фактически достигнутом диалоговом узле, недоступность повторной реплики, изменение карточки UI и состояние после save/load. Локально: 106 JS, 2 дела, **201/201 тест**.
- Ручной браузерный прогон всё ещё нужен; `main` не изменять без разрешения владельца.

## 2026-11-14: журнал следственных задач без спойлеров

- `InvestigationBoard.getInvestigationChecklist(context)` вычисляет ориентиры на основе доступных игроку данных: посещённые места, найденные улики, два различных свидетеля с актуальными показаниями, рабочая гипотеза. Если игрок начал реконструировать алиби, появляется необязательный шаг сопоставить две версии.
- При подготовленном вопросе Кейну журнал отображает следующий доступный шаг — повторить разговор. Никаких скрытых требований, правильного подозреваемого, автоматических доказательств и влияния на концовку нет.
- `BoardUI` показывает «📌 Следственные задачи» как открытый по умолчанию, сворачиваемый блок; прогресс рассчитывается заново, не дублируется в сохранении. Все динамические тексты экранируются.
- Проверено: один NPC с двумя показаниями не засчитывается как два свидетеля; старые/пересмотренные claims не подменяют актуальные; подготовленный вопрос переживает сохранение и исчезает при отмене; интерфейс корректно выводит условный текст.
- Локально: синтаксис 106 JS, валидация 2 дел, **201/201 тест**. Ручной браузерный прогон пока отсутствует, `main` не изменять без разрешения владельца.

## 2026-11-14: компактная доска расследования

- Последний CI по карточке подготовленного вопроса: [Quality checks #1396](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43572129584) — успешно, 198/198 тестов.
- Доска теперь группирует гипотезы, хронологию, алиби и показания в четыре нативных HTML `<details>` (доступны с клавиатуры). Слоты и пул улик остаются на виду.
- `BoardUI._expandedTools` сохраняет состояние раскрытия при обычном `board:updated`/`inventory:changed` rerender, чтобы игрок не терял рабочий раздел после добавления улики. По умолчанию открыты гипотезы; при загрузке подготовленного вопроса Кейну открывается алиби.
- Добавлены CSS для фокуса клавиатуры, компактных заголовков и адаптивной ширины содержимого. Регрессионный тест проверяет раскрытие/закрытие, сохранение состояния и автооткрытие алиби.
- Локально: 106 JS, 2 дела, **199/199 тестов**. Ручной браузерный прогон (включая узкий экран) всё ещё нужен; `main` не изменять без согласия владельца.

## 2026-11-14: понятная обратная связь по вопросу Кейну

- Последний CI изоляции локаций: [Quality checks #1388](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43571714482) — успешно, 197/197 тестов.
- После подготовки вопроса о маршруте доска теперь сохраняет видимую карточку «ВОПРОС КЕЙНУ ПОДГОТОВЛЕН»: начать новый разговор с Кейном, возможный маршрут ещё не доказывает вину.
- В карточке есть «ОТМЕНИТЬ ВОПРОС»: `cancelRouteQuestion` отменяет следственный вопрос, но оставляет оригинальные алиби и источники. Проверка доступности реплики в DialogueEngine сразу реагирует на отмену.
- Добавлены отдельное оформление карточки в `board.css` и модельные тесты перехода «подготовить → сохранить/загрузить → увидеть подсказку → отменить»; локальные проверки: 106 JS, оба дела, **198/198 тестов**.
- Автоматический браузерный прогон Chromium в этом контейнере всё ещё блокируется системными разрешениями на сокеты; визуальный тест интерфейса и мобильной ширины остаётся открытым.

## 2026-11-14: изоляция посещённых мест между расследованиями

- Проверен CI после подготовки вопроса Кейну: [Quality checks #1380](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43571450435) — успешно, 195/195 тестов.
- Найден реальный риск игрового сценария: `LocationManager.visitedLocations` сохранял посещения предыдущего дела при `CaseManager.loadCase` нового дела. Это могло отображать лишние локации в выборе места для алиби.
- При *новом* деле посещения теперь очищаются до первой поездки, а начальная локация записывается заново. Восстановление текущего дела из сохранения по-прежнему сохраняет историю посещений.
- `_knownAlibiLocations` дополнительно пропускает только посещённые места активного дела и их непосредственные подлокации; даже старые сохранения с общим списком не раскрывают места чужого дела.
- Новые интеграционные/модельные тесты покрывают переключение дел и фильтр UI. Локально: 106 JS, 2 дела, **197/197 тестов**.
- Ручной браузерный сценарий пока не завершён: запуск Chromium в текущем Linux окружении упёрся в `socket() failed: Operation not permitted` (sandbox системных сокетов). Не утверждать, что визуальная проверка выполнена. Следующий шаг — запустить в доступном браузере сценарий: дело №2 → посетить бар/переулок/будку → создать две версии алиби → подготовить вопрос → допрос Кейна → сохранить/загрузить, проверить мобильную вёрстку.

## 2026-11-14: подготовленный вопрос по маршруту в допросе Кейна

- При обнаруженном временном противоречии маршрута для персонажа «Кейн»/«Виктор Кейн» в деле №2 на доске появляется действие «Подготовить вопрос Кейну». Оно не даёт insight или доказательства и требует реальных двух записей алиби, привязанных к посещённым местам.
- `InvestigationBoard.routeQuestions` сохраняет пары записей и собеседника с ID дела; старые сохранения без поля работают. При удалении исходных записей или переключении дела вопрос становится недоступен.
- `DialogueEngine.setInvestigationBoard` и условие `route_question_prepared` открывают новый уточняющий вопрос в первых/повторных допросах Кейна. Кейн оспаривает предположение о маршруте и просит независимые свидетельства — без автоматического признания, озарения или пересмотра показаний.
- Сохранён прежний порядок существующих ответов, чтобы не нарушить игровые и тестовые сценарии. Тесты проверяют gate, ответ Кейна без insight, сохранение, удаление исходных записей и границы дел.
- Локально: синтаксис 106 JS, валидация 2 дел, 195/195 тестов. Необходимы ручная проверка доски, повторного разговора с Кейном и мобильной вёрстки; `main` не трогать без согласия владельца.

## 2026-11-14: сценарные маршруты для проверки алиби

- В `CASE_002.alibiRoutes` задан небольшой явный граф обычных переходов: бар Джо — переулок — телефонная будка — станция и ответвление к ночной закусочной. Веса в минутах — сценарные оценки для проверки, **не** установленные маршруты NPC и не вычисления из координат карты.
- `InvestigationBoard.reviewAlibiRoutes(edges, knownLocations)` сравнивает временной бюджет двух записей об одном персонаже, если обе привязаны к посещённым локациям и маршрут целиком проходит через посещённые узлы. Поддержаны направленные и двусторонние переходы, минимальная сумма минут и сохранения существующих алиби.
- Отсутствие маршрута не объявляется невозможностью перемещения, ориентировочная оценка не создаёт улику и не устанавливает вину. UI передаёт маршруты только активного дела, а места — только посещённые.
- Регрессионный тест проверяет минимальный маршрут, недоступный промежуточный узел, отсутствие графа, направленность, сохранение/загрузку и отсутствие ложного вердикта.
- Локальные проверки: 106 JS, данные 2 дел, 193/193 тестов. Ручной браузерный прогон UI/мобильной ширины ещё нужен. PR #1 не сливать без разрешения владельца.

## 2026-11-14: часы работы посещённых локаций в реконструкции алиби

- В алиби можно необязательно привязать указанное место к *посещённой* локации (поле `locationId`). Свободный текст и существующие сохранения остаются рабочими.
- `InvestigationBoard.reviewAlibiLocationHours(knownLocations)` сравнивает интервал с обычным режимом работы, включая ночной график через полночь и полностью круглосуточные места. В результате только вопрос о доступе после закрытия, **не** вывод о лжи или невозможности присутствовать.
- UI передаёт только посещённые локации, не раскрывая скрытые места. Неизвестные `locationId` отвергаются при добавлении, если их нет в явном контексте.
- Добавлен регрессионный тест на ночной бар, границу закрытия, длинный интервал, круглосуточный объект, недоступную локацию и загрузку старых сохранений.
- Перед публикацией: локальные `npm run check`, `npm run validate:data`, `npm test`, `npm run build`. Ручная браузерная проверка остаётся задачей; PR #1 не сливать без разрешения.

Updated: 2026-11-13

## Repository state

- Repository: https://github.com/DoctorStrangeSH/GhostSignal
- Working branch: `refactor/foundation-quality-pass`
- Pull request: https://github.com/DoctorStrangeSH/GhostSignal/pull/1
- PR #1 is open and must not be merged without the owner's approval.
- `main` has not been modified by this work.

## Current verified baseline

Latest confirmed CI on the current cooperation/testimony pass:
- JavaScript syntax check: 100 files passed.
- Game-data validation: 2 cases, 14 locations, 13 NPCs, 61 objects, 14 dialogues.
- Unit and controller tests: 124 passed, 0 failed.
- Push CI: https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43454601640
- PR CI: https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43454611294 (last observed in progress when this note was written).

Run locally:
```bash
npm run check
npm run validate:data
npm test
npm run build
```

Run locally:
```bash
npm run check
npm run validate:data
npm test
npm run build
```

## Important changes in this branch

### Gameplay and narrative
- Case 001 starts at 20:00 to match the evening/nocturnal story and porter schedule.
- Case 002 starts at 00:30; the prologue, witness accounts and scene timing now describe an after-midnight poisoning.
- Blackwood survives the poisoning. Case 002 is an attempted-murder case, not a completed murder.
- Anna did not leave the bar after arguing; she moved from Blackwood's table to the counter.
- Kane picks up Anna's vial through a napkin, changes its contents in the restroom, doses Blackwood and leaves the vial under the table to frame Anna.
- The bar photograph has a plausible source and is explicitly corroborative, not conclusive on its own.
- Anna has a dedicated, warrant-gated apartment with an inspectable desk that yields the threat note.
- The sergeant's warrant dialogue is generic enough to work for the apartment and bank records in either case.

### NPCs and scenes
- NPCManager supports `case:<id>` special dialogue conditions and persists active case context.
- Case 002 now routes the bartender to `dialogue-bartender-case2`.
- NPCs without work shifts now appear at their home locations when awake.
- LocationManager merges default location objects with all active-case scene objects, deduplicating them and respecting night-only items.
- The poison vial is now obtainable by examining the overturned glass.

### Evidence and endings
- Registered evidence chains in each case's `evidence.js` are now canonical; duplicate inline arrays were removed from case indexes.
- EvidenceChainSystem loads registered chains and restores completed-chain state after continuing a save.
- Broken case 001 chain prerequisites were replaced with actually obtainable evidence/insights.
- AlternateEndings reads the registered endings, checks confession insights and evidence thresholds, and returns the correct case-specific outcome.
- Ending registry IDs are namespaced by case to prevent case 002 from overwriting case 001 endings.
- Solving a case now displays its authored ending and applies bonus reputation and unlock rewards.
- Perfect-ending conditions now use the exact insight IDs emitted by the confession dialogues.

## Latest continuation pass (2026-11-13)

- `CaseManager.fromJSON` now falls back to `progress.activeCase` when the saved case snapshot is missing, and treats that field as authoritative if snapshots disagree.
- Case-specific progress counters/events are discarded when the serialized case belongs to a different case; warrant unlocks are re-evaluated on restore.
- `NPCManager.fromJSON` reconstructs contacts from the active case when the NPC snapshot is missing, empty, or stale.
- `EvidenceChainSystem.fromJSON` and `loadChainsForCase` prevent completed chains from leaking between different cases.
- Starting a new case clears the previous current location before travel, so no travel time is charged from the previous investigation.
- `GameTime.setTime` notifies the clock and other subscribers when a case sets its start time.
- Added `tests/game-flow.test.mjs`, which loads the actual data scripts referenced by `index.html` and exercises both cases with the real case, NPC, location, inventory, evidence-chain and ending systems.
- Evidence chains are reconciled after event listeners are bound on restore and immediately after a new case starts, so already-collected prerequisites cannot remain silently unprocessed.
- CI on the latest tested commit passed: 92 JS files, data validation (2 cases / 14 locations / 13 NPCs / 59 objects / 14 dialogues), and 21 tests (21 passed, 0 failed).

## Architecture extraction pass (2026-11-13)

- Added `assets/js/controllers/navigationController.js`. Screen navigation, tab switching, main-menu shortcuts, global shortcuts and navigation buttons now live outside App.
- App retains compatibility wrappers (`navigateTo`, `_switchTab`, `_bindNavigation`, `_bindKeyboard`, `_bindGlobalShortcuts`) so existing game code and event callbacks keep their current entry points.
- Added `assets/js/controllers/saveController.js`. Snapshot serialization and local persistence are centralized there; cloud synchronization remains with SyncManager.
- App retains `_quickSave` and `_saveProgress` wrappers. All direct `storage.saveProgress(this.progress)` calls were moved behind SaveController.
- Both controllers are loaded before `assets/js/core/app.js` in `index.html`.
- Added `assets/js/controllers/eventController.js`: all 31 App-level event subscriptions and the two periodic autosave/cloud-sync timers moved out of App. EventController tracks unsubscribe callbacks, prevents duplicate binding and exposes `dispose()` to release subscriptions and timers.
- Added 4 navigation controller tests, 3 save controller tests and 2 event controller lifecycle/dispatch tests in separate test files.
- Latest confirmed CI: 96 JavaScript files checked; game-data validation passed (2 cases, 14 locations, 13 NPCs, 59 objects, 14 dialogues); 35 tests passed, 0 failed.

## CaseController extraction (2026-11-13)

- Added `assets/js/controllers/caseController.js` and loaded it before `app.js`.
- `CaseController` now owns the App-facing case selection/start/resume flow. `CaseManager` remains the owner of case rules, event progress and per-case state.
- `App.loadCase(caseId)` remains as a compatibility wrapper; EventController and NavigationController keep calling the same public entry point.
- Unknown case IDs, missing progress/CaseManager and rejected CaseManager loads now return `false` without navigating to the investigation screen or persisting a bogus active case.
- Resuming the already active case does not call `CaseManager.loadCase`, so it does not reset evidence, time, visited locations or completed events.
- Case headers are updated safely when the corresponding DOM nodes exist; location rendering uses the saved current location, then the case start location.
- Added `tests/case-controller.test.mjs`: five tests cover fresh start, resume, unknown ID, rejected load and pre-initialization.
- Latest CI for this change: 96 JavaScript files checked; 2 cases / 14 locations / 13 NPCs / 61 objects / 14 dialogues validated; 37 tests passed, 0 failed.

## Narrative continuity pass (2026-11-13)

- Case 002 chapter 5 previously stated that Kane had already confessed, while chapter 6 contained the actual interrogation/confession. Chapter 5 now clearly frames the solution as the detective's evidence-based reconstruction, calls out the contradiction between Kane's alibi and Eva/waiter testimony, and leaves the confession for chapter 6.
- Case 001's locked-room premise lacked a physical explanation for the inside door chain: Mary said she left, but the porter later found the chain engaged and had to cut it.
- Added the visible `door_chain` scene object to room 304. Examining it reveals a bent wire fragment and the `chain_trick` insight; the fragment can be collected and examined as evidence.
- Added a conditional follow-up in Mary's confession: if the player found the clue, she explains how she slid the chain into its bracket from outside with the hooked wire, and why a fragment remained in the latch.
- The chain object is included in the room intro highlights and triggers a contextual notification. The extra evidence item is accounted for by moving Case 001's evidence threshold and partial-ending condition from 5 to 6, preserving the previous evidence requirement.
- Added narrative continuity regression coverage for the Case 002 confession sequence and the Case 001 chain clue, witness explanation and ending threshold.
- Latest CI after the narrative changes: 96 JavaScript files; data validator passed (2 cases, 14 locations, 13 NPCs, 61 objects, 14 dialogues); 37 tests passed, 0 failed.

## NPC memory, evidence presentation and contradictions (2026-11-13)

- Added `assets/js/npc/npcMemoryService.js`: per-case/per-NPC records with conversation count, bounded dialogue history (last 100 entries), selected answers, trust (0–100), presented evidence and explicit narrative claims.
- Memory is backward compatible with saves that do not contain `npcMemoryData`; it is included in SaveController quick snapshots and persisted on `npc:memory_changed`.
- DialogueEngine records dialogue starts, visited nodes, selected answers and claims. Calm answers increase trust by 1; aggressive answers reduce it by 3; trust is clamped to 0–100.
- Added explicit claim metadata to Case 002 waiter, bartender and Kane dialogue. Claims are compared only when they share the same topic and have different normalized values; corroborating claims do not trigger false positives.
- Kane now states that he left before the poisoning. If the player has the waiter's direct testimony, a new conditional answer confronts him; his evasive response unlocks `kane_alibi_broken`. Potential conflicts are not announced automatically: the player must compare statements in the investigation journal and prepare a confrontation.
- Added evidence presentation to the call/dialogue UI. The player can present any collected evidence (including evidence already pinned to the investigation board); each NPC remembers which items were shown and duplicate presentations are blocked. Dialogue data can define NPC-specific reactions and grant insights.
- NPC contact cards now show trust, conversation count and presented-evidence count after the first interaction.
- Polished two Case 002 dialogue lines to remove accidental English words from Russian narration.
- Added 11 focused tests across NPC memory, dialogue integration and event persistence; SaveController coverage also includes `npcMemoryData`.
- Latest verified CI: 97 JavaScript files; 2 cases, 14 locations, 13 NPCs, 61 objects and 14 dialogues validated; 48 tests passed, 0 failed.

## Known limitations / next tasks

1. **Manual playthrough is still required.** CI validates syntax, data links and unit tests, but does not run a browser end-to-end test. Play both cases from a fresh save and verify every route, time gate, clue chain and ending.
2. Create real noir raster illustrations for locations, portraits, documents and evidence. The current scene art panel is CSS atmosphere only, not final authored artwork.
3. Continue CaseController beyond selection/start/resume: move reset and ending orchestration only after mapping their event side effects and adding regression tests. Then extract initialization/bootstrap responsibilities; App remains the composition root. Then gradually migrate globals to ES modules.
4. Add versioned migrations for the new NPC memory snapshot before future save-schema changes, then improve the cloud/local merge strategy. Current conflict handling preserves both versions and asks the user to choose; it does not merge individual fields.
5. Audit all `innerHTML` usage for untrusted player/cloud data.
6. Verify Firebase Firestore and Storage security rules in Firebase Console.

## Working rules

- Continue on `refactor/foundation-quality-pass` unless the PR state requires a new branch.
- Do not push directly to `main`.
- Do not merge PR #1 without explicit owner approval.
- Preserve existing assets and content unless a tested replacement is ready.
- Update this file and `docs/REFACTORING_ROADMAP.md` after meaningful changes.

## Свидетельский журнал и ручное предъявление противоречий (2026-11-13)

- `NPCMemoryService` version 2 хранит provenance каждого явного claim: источник, место, временную метку/описание времени, обстоятельства, узел и timestamp записи. Старые claims без новых полей продолжают читаться с fallback на npcId.
- Добавлены `getStatements()`, `getStatementById()` и `compareStatements()`. Сопоставление различает пропущенный выбор, повтор одной записи, неизвестную запись, разные темы, совпадающие показания и реальное противоречие.
- Подготовка предъявления (`prepareConfrontation`) разрешена только для двух известных claims одной темы с разными значениями и одного из NPC — источников этих claims. Подготовленное действие сохраняется в per-case journal.
- В `BoardUI` добавлен журнал показаний: источник, краткое утверждение, место и обстоятельства; игрок вручную выбирает две записи, сравнивает их и выбирает, кому предъявить конфликт.
- В `CallInterface` появляется кнопка предъявления только во время разговора с выбранным NPC. `DialogueEngine.presentPreparedContradiction()` использует заданную реакцию диалога, фиксирует предъявление, выдаёт insight при наличии и блокирует повторное предъявление той же пары тому же NPC.
- Для Кейна добавлена реакция: он признаёт, что вернулся в зал, но отрицает подход к столику. Это даёт `kane_alibi_broken` и открывает дальнейшие варианты допроса.
- Убрано автоматическое предупреждение «обнаружено противоречие»: система больше не раскрывает игроку готовый вывод до его самостоятельного сопоставления. Событие остаётся доступным для внутренних слушателей.
- Данные утверждений Томаса, Джо и Кейна дополнены источником, локацией и обстоятельствами.
- Добавлены тесты provenance, всех исходов сравнения, подготовки/сохранения/однократного предъявления и сквозного ответа Кейна.
- Проверенный CI: 97 JavaScript-файлов; валидатор — 2 дела, 14 локаций, 13 NPC, 61 объект, 14 диалогов; **52/52 теста успешно**.
- Ручной браузерный прогон UI пока не выполнен. Следующая проверка — собрать показания Томаса и Кейна, сопоставить их на доске, подготовить допрос Кейна, предъявить конфликт и перезагрузить игру для проверки сохранения.

## Психология NPC и намеренная ложь (2026-11-13)

- `NPCMemoryService` обновлён до версии 3. Существующие записи при чтении мигрируют лениво: старым NPC добавляются `pressure: 0` и пустой `liesExposed`; неизвестные контакты не создаются побочным чтением.
- Каждое выбранное действие диалога теперь меняет доверие и давление. Базовые эффекты tone: calm (+1 trust, -1 pressure), reassuring (+3, -3), direct (0, +2), aggressive (-3, +8), threatening (-5, +12). Данные ответа могут переопределять `trustDelta`/`pressureDelta`.
- В NPC data второго дела добавлены индивидуальные пороги открытости/давления и локализованные названия психологического состояния. NPCManager отдаёт вычисленное состояние; карточки контактов обновляются при изменении памяти.
- DialogueEngine поддерживает условия `trust_at_least:N`, `trust_below:N`, `pressure_at_least:N`, `pressure_below:N`, `lie_exposed:claimId`, `disposition:name`, а также композиции `all:condition&condition` и `any:condition&condition`.
- Томас больше не оформляет официальное показание автоматически после рассказа. Он выдаёт claim `waiter-kane-at-poisoning` и insight только если доверие достигло порога и давление достаточно низкое; при низком доверии/высоком давлении он откладывает показания, но может вернуться к разговору после подготовки защиты.
- Ложь хранится только если автор данных пометил claim как `deception: { deliberate: true }`. Само противоречие не считается доказательством умышленной лжи.
- При предъявлении такого claim источнику NPCMemoryService записывает `lie_exposed`, повышает давление и показывает раскрытую ложь в карточке контакта. Для Кейна это работает с его ложным алиби; реакция и последующие варианты диалога зависят от раскрытой лжи/уровня давления.
- Добавлены тесты миграции v2→v3, pressure/trust, явной лжи, условий диалога и альтернативного исхода разговора с Томасом.
- Важно: автоматического NLP-распознавания лжи нет. Умышленность задаётся только сценарными данными, чтобы система не обвиняла NPC из-за ошибки памяти или неточного свидетельства.

## Долговременные обещания NPC (2026-11-13)

- `NPCMemoryService` обновлён до версии 4. У каждой записи NPC теперь есть массив `promises`; старые версии автоматически получают пустой массив при нормализации.
- Выбранный ответ диалога может содержать data-driven поле `promise`. Обещание фиксируется только после фактического выбора игроком, а не при просмотре узла/варианта.
- Поддерживаются условия исполнения: `case_solved`, `insight_gained`, `item_acquired`. Обещания сохраняются вместе с per-case памятью и переживают перезапуск.
- EventController связывает обещания с игровыми событиями: получение insight/предмета исполняет соответствующее обещание; при закрытии дела оставшиеся обещания завершаются. Успешное закрытие исполняет обещание типа `case_solved`; провал дела нарушает все оставшиеся обещания.
- Исполненное обещание повышает доверие (настраивается в данных, по умолчанию +3) и немного снижает давление. Нарушенное снижает доверие (по умолчанию -6) и повышает давление. Итог и причина сохраняются в истории NPC.
- NPCManager передаёт список обещаний в карточки контактов. UI показывает последние два обещания со статусами «Ожидает», «Выполнено», «Нарушено».
- В деле №2 Томасу можно пообещать безопасность семьи и прекращение угроз Кейна. Обещание фиксируется только если игрок выбирает ветку поддержки; оно исполняется только при получении `full_confession_kane` (идеальная концовка, где Кейн арестован и признан виновным). Если дело закрыто частично или провалено без этого insight, обещание нарушается — нельзя считать безопасность семьи гарантированной просто из-за закрытия дела.
- Автотесты покрывают запись, дубликаты, сохранение/загрузку, исполнение по insight и предмету, завершение по исходу дела, нарушение обещаний и интеграцию с EventController.
- Ограничение текущего среза: нет календарных дедлайнов и отдельного UI-журнала обещаний; обещания закрываются при событиях, явно заданных в сценарии, или при завершении дела.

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

1. Пока распространение задаётся явно через сценарное поле `report.recipients`; автоматической сети связей/случайных разговоров NPC нет.
2. Следующий безопасный шаг — добавить доверие к источнику и возможность подтверждать/опровергать слух независимым свидетелем.
3. Затем ввести историю версий показаний: NPC может уточнить claim после новой улики, но исходная запись и причина изменения останутся в деле.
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

## Социальная сеть NPC с отложенной передачей (2026-11-13)

- Добавлен `NPCSocialNetwork`: направленные связи задаются данными дела; ребро хранит тип отношений, базовое доверие, канал, задержку, порог доверия, допустимые типы сведений и право пересылки.
- Каналы `in_person`, `phone` и `message` имеют разные условия доставки. Личная встреча требует общей локации и доступности обоих NPC; звонок — доступности обоих и поддержки звонков; сообщение ждёт доступности получателя.
- Многошаговая передача ограничена `maxHops`. Слух сохраняет первоначальный источник, непосредственного передатчика, исходный диалог и ответ, канал и полный маршрут.
- Взаимная защита задаётся на конкретном ребре. Если слух касается защищаемого NPC, персонаж может не передавать его; отказ остаётся в журнале `withheld`.
- Очередь и журнал доставок сохраняются в `npcSocialData`; сохранения без этого поля продолжают загружаться.
- Для дела №2 описаны связи коллег Томаса и Джо, сестёр Анны и Евы, а также ограниченная связь бармена с журналисткой. Сведения о Томасе Джо не передаёт прессе, защищая коллегу.
- Диалоги Томаса используют временную социальную сеть вместо мгновенной передачи по списку `recipients`; старый механизм оставлен для совместимости.
- Карточки NPC показывают связи и текущее доверие. Добавлены тесты временных задержек, доступности, маршрутов, защиты и сохранения.

## Проверка социальной сети NPC (2026-11-13)

- Ветка `refactor/foundation-quality-pass` включает `NPCSocialNetwork` и временную передачу слухов.
- Последний подтверждённый GitHub Actions: **98 JavaScript-файлов**, **87/87 тестов**, 0 ошибок.
- Дополнительные проверки: NPC-to-NPC звонки не зависят от доступности звонка для игрока; взаимные отношения не дублируются в карточках; при доставке сохраняется первоначальный источник и цепочка передачи.
- После сброса дела NPCManager повторно получает ссылки на память и социальную сеть при старте следующего дела.
- PR #1 остаётся открытым; `main` не менялся. Ручной браузерный прогон не выполнялся.

## Хроника социальных контактов (2026-11-13)

- `NPCSocialNetwork` обновлён до версии 2. Старые сохранения без журнала автоматически получают пустой `eventLog`.
- События сети сохраняются в истории дела: исходное сообщение, запланированная передача, фактическая доставка, задержка, истечение срока и сокрытие сведений.
- Запись содержит игровой день/время, отправителя, получателя, канал, тип отношений, маршрут, краткое содержание и причину блокировки/задержки.
- Сокрытие не раскрывает текст секрета: журнал сообщает, кого защищали и почему передача остановлена.
- Журнал ограничен последними 300 событиями на дело; ID событий последовательные и сохраняются.
- NPCManager предоставляет журнал интерфейсу; NPCListUI показывает отдельную «Хронику контактов» над карточками персонажей.
- Добавлены тесты порядка событий, атрибуции, фильтра по NPC, сокрытия без утечки содержания, единичной записи задержки и миграции/сохранения журнала.
- CI для этого этапа ещё требуется проверить; ручной браузерный прогон не выполнялся.

## Хроника социальных контактов — CI подтверждён (2026-11-13)

- `NPCSocialNetwork` v2 сохраняет отдельный журнал событий на дело; старые сохранения безопасно мигрируют.
- Записи фиксируют: сообщение источника, запланированную передачу, доставку, задержку (один раз на попытку доставки), истечение срока, дубликат и сокрытие сведений.
- Для каждого события сохраняются игровой день/время, отправитель, получатель, канал, отношения, маршрут и причина. Содержание секретного сообщения не попадает в запись о сокрытии.
- NPCManager отдаёт журнал UI; вкладка контактов показывает «Хронику контактов» над карточками NPC. Обновление приходит по `npc:social_network_changed`.
- Тесты проверяют атрибуцию, порядок, фильтрацию по NPC, защиту содержания, задержки, сохранение и миграцию.
- **Подтверждённый CI на head `29e5735b849792c8fbf3b4b9c8c10caa59c72088`: 98 JS-файлов, 91/91 тест, 0 ошибок.**
- Успешные проверки: [push](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43436328710), [pull request](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43436338343).
- PR #1 открыт; `main` не изменён. Браузерный ручной прогон ещё не выполнялся.

## Мотивы, лояльность и предательство NPC (2026-11-13)

- Новый файл `assets/js/npc/npcMotivationService.js` содержит `NPCMotivationService`. Он загружает `caseData.npcMotivations`, нормализует мотивы/лояльность и рассчитывает эффективную лояльность с учётом давления.
- Формула: `effective = baseStrength - pressure * (1 - weightedPressureResistance)`. Вес и устойчивость каждого мотива ограничены безопасными диапазонами; результат ограничен 0–100.
- `evaluateDisclosure` возвращает решение: `loyalty_protection` либо `loyalty_broken`. Если лояльность сломана, `NPCSocialNetwork` фиксирует `betrayal` и продолжает передачу. Отправка напрямую самому защищаемому NPC не блокируется.
- В деле №2 описаны индивидуальные мотивы и связи восьми персонажей. Джо защищает Томаса, но после угроз/сильного давления может выдать сведения журналистке; Ева сильнее сопротивляется давлению ради Анны.
- `DialogueEngine` получил условия `motive:<id>`, `loyalty_at_least:<npcId>:<score>`, `loyalty_below:<npcId>:<score>` для авторских веток. Сервис подключён в `App`, `EventController` и загружается перед `NPCSocialNetwork`.
- Скрытые профили не выводятся в карточки NPC. Текущее давление хранится в уже существующей памяти NPC, поэтому новый формат сохранения не добавлялся.
- Тесты покрывают взвешенную устойчивость, защиту при низком давлении, предательство при высоком давлении, фактическую доставку после предательства и условия диалоговых веток.
- **Подтверждённый CI:** 99 JS-файлов, 95/95 тестов, 0 ошибок. [Push CI](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43438761151).
- PR #1 остаётся открытым; `main` не изменён. Ручной браузерный прогон не выполнялся.

## Знание детектива и раскрытие социальных событий (2026-11-13)

- `NPCSocialNetwork` v3 хранит два уровня: полную внутреннюю `eventLog` мира и `knownEventIds` — только те записи, которые были раскрыты детективу. `discoveryLog` сохраняет метод, источник и игровое время раскрытия.
- Старые `npcSocialData` мигрируют автоматически: старые события остаются в истории, но не считаются известными игроку без подтверждения.
- `revealEventsForReport(reportId, discovery)` требует допустимый метод `dialogue`, `observation`, `document` или `evidence`, непустой `sourceId` и может фильтровать по типу события и участникам.
- `DialogueEngine.selectAnswer` обрабатывает `answer.revealSocialEvents` только при выборе ответа; sourceId генерируется из ID диалога, узла и индекса ответа.
- `NPCManager.getSocialEventLog` возвращает только известные события. UI показывает «Известные контакты», а не внутреннюю хронику.
- В диалоге Джо подтверждается доставка сведений от Томаса. Если Джо предал Томаса под давлением, Лора может рассказать об этом только после фактического получения слуха; её ответ раскрывает игроку события передачи/предательства.
- Удалены из карточек NPC скрытые социальные связи и слухи, которые персонажи ещё не сообщили детективу.
- При усечении внутренней истории до 300 записей старые ID и ссылки на раскрытия также удаляются.
- **Подтверждённый CI:** 99 JS-файлов, 97/97 тестов, 0 ошибок. [Push CI](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43439896990).
- Ручной браузерный прогон не выполнялся; PR #1 открыт, `main` не менялся.

## Живые отношения NPC — текущая реализация (2026-11-13)

- Новый `assets/js/npc/npcRelationshipService.js` (`NPCRelationshipService`) загружает `caseData.npcRelationships`, нормализует связи и правила, инициализирует направленное доверие в `NPCMemoryService` и сохраняет расписания в `npcRelationshipData`.
- Схема `bonds`: `id`, `fromNpcId`, `toNpcId`, `relationship`, `label`, `trust`, `reciprocal`.
- Схема `autonomousInteractions`: `id`, `relationshipId`, участники, `interaction` (`support|conflict|reconcile|avoidance`), `channel` (`in_person|phone|message`), задержка/интервал, условия по доверию и давлению, trust deltas, краткое описание.
- Встречи проверяют расписания NPC; `in_person` требует совпадения локаций, `phone` требует доступности обоих, `message` асинхронен. Недоступные контакты откладываются с ограниченными повторами; правила не создают бесконечный поток.
- `EventController` запускает симуляцию на `time:changed`, сохраняет изменения отношений/событий; `SaveController` и `App._defaultProgress` включают `npcRelationshipData`.
- `NPCSocialNetwork` сообщает сервису о передаче слухов, защите и предательстве. Доставка даёт небольшой плюс доверию; защита усиливает связь с защищаемым NPC; нарушение лояльности снижает доверие к предателю.
- `DialogueEngine` раскрывает отношения из `node.revealRelationships` и `answer.revealRelationships` при реальном посещении узла/выборе ответа. Условие `relationship_known:<id>` доступно для последующих веток.
- `NPCManager` передаёт интерфейсу только подтверждённые отношения; удаляет из dossier memory приватные `relationshipTrusts` и NPC-only rumors. `NPCListUI` отображает найденные связи и изменения отношений.
- Реальные данные обновлены для case-001 и case-002; добавлен authoring-шаблон `npcRelationships` в `case-000-template.js`.
- Проверки включают поддержку, конфликт, примирение, отложенную встречу, сохранение открытых связей, интеграцию передачи слухов/предательства и приватность досье.
- **Подтверждённый CI:** 100 JavaScript-файлов, 105/105 тестов, 0 ошибок. [Push](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43443065373) · [PR](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43443075122).
- Визуальный/ручной браузерный прогон пока не выполнялся; PR #1 открыт, `main` не менялась.

**Следующий ИИ:** сначала проверь CI последнего коммита (после этого handoff могут быть ещё изменения), затем добавляй data-driven отношения и способы раскрытия для следующих дел. Не показывай скрытые bonds/rumors напрямую в UI. Не запускай параллельно два update_file на один путь.


## Долгосрочная память NPC — текущая реализация (2026-11-13)

- NPCMemoryService v9 теперь хранит два слоя: cases[caseId][npcId] (локальная память расследования) и people[npcId] (долговременное впечатление о детективе между делами).
- Глобальный профиль: trust, familiarity, interactions, lastSeenCaseId, lastSeenAt, memories (лимит 60, приоритет по importance), nextMemoryId.
- Важные ответы в данных диалога могут задавать memorySummary (до 220 символов), memoryTags (строки до 48 символов), memoryImportance (1–5). Пример и правила: docs/NPC_LONG_TERM_MEMORY.md.
- Начало разговора повышает familiarity; угрозы/агрессия/поддержка создают долговременное впечатление и мягко меняют persistent trust. Ложные обвинения дают долговременный штраф; выполненные/нарушенные обещания фиксируются как сильные события.
- При первом появлении NPC в другом деле локальный trust создаётся из persistent trust. Старые v8 saves без people инициализируются доверием активного дела.
- DialogueEngine поддерживает условия long_term_memory:<tag>, long_term_trust_at_least:N, long_term_trust_below:N, long_term_disposition:<state>, familiarity_at_least:N.
- Joe example: в case-001 player choices tag player_threatened / player_reassured; в case-002 Джо открывает соответствующую реплику и может стать guarded после накопленного недоверия. Условия работают только по NPC текущего диалога.
- Валидатор проверяет, что используемые long_term_memory tags имеют хотя бы один авторский источник в данных диалогов. Скрытые воспоминания напрямую в UI не выводить.
- Последний полностью подтверждённый кодовый CI на 67accb8: 100 JS, 112/112 тестов, валидатор: 2 cases / 14 locations / 13 NPCs / 61 objects / 14 dialogues. [Push](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43445978221) · [PR](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43445986918).
- Последние изменения документации после этого коммита должны получить свой CI. PR #1 открыт, main не менялась; ручной браузерный прогон ещё не выполнен.

**Следующий ИИ:** сначала проверь CI последнего HEAD SHA. Затем расширяй cross-case memory на других повторяющихся NPC. Не показывай сырые воспоминания игроку без сюжетного раскрытия. Держи локальные факты дела отдельно от глобального отношения NPC к детективу и от отношений NPC друг к другу.


## Межделовые отношения NPC (NPCRelationshipService v2)

- Добавлено worldTrusts: глобальная направленная карта доверия между NPC, сохраняется в npcRelationshipData.
- setCase гидратирует case-local NPCMemoryService.relationshipTrusts из глобального слоя; если глобальной записи ещё нет, берёт текущее case-local значение или authored bond.trust и создаёт world запись.
- Все автономные действия и recordInteraction обновляют оба слоя. Сброс case-local состояния не очищает глобальные отношения.
- Раскрытие связи детективу, discoveryLog и расписания остаются case-scoped. Не показывать worldTrusts напрямую в UI.
- Сохранения NPCRelationshipService v1 без worldTrusts автоматически получают глобальные записи из активного дела при setCase.


## Повторяющаяся связь Joe / Sergeant Mills

- В case-001 и case-002 используется одинаковый bond ID bartender-sergeant. Case-001 задаёт стартовое доверие 55 и одно телефонное взаимодействие Джо с Миллсом; case-002 повторно описывает ту же пару с тем же ID.
- NPCRelationshipService v2 должен переносить текущее доверие через worldTrusts. Case-local discovery и расписания при этом остаются отдельными.
- Последний подтверждённый CI на HEAD ae8e137: 100 JS, 113/113 тестов, validator: 2 cases / 14 locations / 13 NPCs / 61 objects / 14 dialogues. [Push](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43446773933) · [PR](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43446780426).
- Ручной браузерный переход case-001 → case-002 всё ещё не выполнялся.


## Личные цели и автономные действия NPC — 2026-11-13

- NPCRelationshipService v3: глобальные worldTrusts и worldGoals. worldGoals[npcId][goalId] содержит title, description, priority, target, progress, status, createdInCaseId, updatedAt, history (лимит 40).
- В npcRelationships.goals авторятся цели; автономные взаимодействия указывают goalId, goalNpcId и goalProgress. goalNpcId позволяет событию одного NPC продвигать цель другого (например, журналистка поддерживает бармена).
- Прогресс засчитывается только после реального выполнения автономного действия (после расписания/доступности/условий). maxOccurrences предотвращает повторное начисление после одноразового действия.
- Условия автономных действий: requiresGoalId, requiresGoalNpcId, requiresGoalStatus, requiresGoalProgressAtLeast, requiresGoalProgressBelow. Важно: goalId — награда/цель действия; requiresGoalId — отдельное предусловие, не смешивать.
- API: getGoalProgress(npcId, goalId), isGoalCompleted(npcId, goalId), getPersonalGoals(npcId). Сырые цели/история не выводятся в досье автоматически.
- DialogueEngine conditions: npc_goal_completed:<id>, npc_goal_progress_at_least:<id>:N. Джо в case-002 имеет ветку community_support, доступную только если межделовая цель maintain_bar_community завершена.
- Авторские цели: case-001 — protect_mary, maintain_bar_community, keep_in_touch_with_mills; case-002 — maintain_bar_community, protect_staff, protect_sister, publish_exclusive, keep_in_touch_with_mills.
- Автономный сюжет: Лора отправляет Джо настойчивое сообщение за эксклюзив через 8 игровых часов (один раз); это конфликт и влияет на доверие, одновременно продвигая publish_exclusive. Ева звонит Анне; Джо поддерживает Томаса; Фрэнк поддерживает Мэри.
- Валидатор проверяет владельцев, target/priority, ссылки из autonomousInteractions, prerequisites и диалоговые ссылки.
- Последний подтверждённый CI на HEAD a404677: 100 JS, 116/116 тестов, validator: 2 cases / 14 locations / 13 NPCs / 61 objects / 14 dialogues. [Push](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43449199159) · [PR](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43449211944).
- Следующая обязательная ручная проверка: ускорить игровое время, проверить тайминги/одноразовость Лоры, переход case-001 → case-002, сохранение и восстановление goal progress. CI не заменяет игровой прогон.

**Следующий ИИ:** сначала проверь актуальный HEAD и Actions. Не меняй main и не сливай PR без разрешения. Расширяй личные цели на другие повторяющиеся NPC, но сюжетные последствия связывай с доказательствами и доступностью. Не раскрывай скрытые события автоматически. Следи, чтобы время не обрабатывало один и тот же одноразовый rule повторно после save/load.


- Дополнительно journalist.js: когда личная цель journalist/publish_exclusive завершена автономным сообщением Джо, Лора в следующем разговоре открывает deadline_followup. Она прямо говорит, что уже написала Джо и дала понять, что дедлайн не будет ждать. Условие — npc_goal_completed:publish_exclusive; до события ветка скрыта.
- CI на code HEAD 3e813be: 100 JS, 118/118 tests, 0 fail; validator 2 cases / 14 locations / 13 NPCs / 61 objects / 14 dialogues. [Push](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43449843052) · [PR](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43449855592).


- Важная нарративная защита: Joe/Elias catch-up (case-001) и Lora checks Joe (case-002) имеют maxOccurrences: 1. Иначе повторные взаимодействия могли бы завершить maintain_bar_community без обоих сюжетных этапов, после чего Джо упоминал бы поддержку Лоры, которой ещё не было.
- Последний подтверждённый CI на HEAD 88f366a: 100 JS, 118/118 tests, validator 2 cases / 14 locations / 13 NPCs / 61 objects / 14 dialogues. [Push](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43450190072) · [PR](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43450197252).

## Cooperation readiness и динамические показания — 2026-11-13

- Последний кодовый HEAD: a46911bbe03ad9295ffbb9248b3e6a76277e12fa.
- NPCMemoryService v10: cooperation 0–100 и cooperationHistory per case. getCooperationState(npcId, profile) возвращает score/state/label; getPsychologicalState добавляет только state/label.
- Итоговый score учитывает текущую готовность, текущее доверие/давление и долговременное доверие. cooperationResistance и cooperationThresholds — индивидуальные настройки NPC.
- Ответы могут задавать cooperationDelta; promises поддерживают fulfilledCooperationDelta и brokenCooperationDelta; legacy promises мигрируют к +10/-18. Исходы обвинений также меняют готовность.
- NPCRelationshipService normalizes fromCooperationDelta / toCooperationDelta и применяет их после успешного автономного взаимодействия. Поддержка и примирение Джо с Томасом — одноразовые события; поддержка Евы/Лоры также может повышать готовность близких/друзей.
- DialogueEngine conditions: cooperation_at_least:N, cooperation_below:N, cooperation_state:<state>, has_claim:<id>, has_claim_topic:<topic>. hiddenWhenUnavailable:true скрывает конкретный ответ, пока условие ложно.
- NPCManager удаляет raw cooperation score/history из публичного memory payload; NPCListUI показывает только текстовый статус сотрудничества.
- Томас: после официальных показаний детектив может снова запугать его. При следующем разговоре, если готовность упала до reluctant, появляется скрытая до выполнения условий опция пересмотреть показания. Узел создаёт claim с revisesActiveClaimTopic:true; recordClaim разрешает такую ревизию только при ровно одном активном claim на тему. Предыдущая версия сохраняется как superseded; новая становится active. Никаких evidence/insight не выдаётся.
- Валидатор проверяет cooperation profile/ranges, relationship deltas, answer deltas, promise deltas и ссылки на claims из составных условий.
- CI на HEAD a46911b: 100 JS, 124/124 tests, 0 fail; validator: 2 cases / 14 locations / 13 NPCs / 61 objects / 14 dialogues. [Push](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43453446694) · [PR](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43453456859).

### Следующий шаг
1. Провести ручной прогон: Томас даёт официальное показание → детектив угрожает → повторный разговор → новая версия показания; проверить claim history и отсутствие автоматического evidence/insight.
2. Повторить сценарий при поддержке Джо и проверить, что поддержка реально меняет порог доступности ветки.
3. Проверить save/load до обещания, после обещания, после угрозы и после пересмотра показаний.
4. Добавить похожую механику другим NPC только при наличии сюжетной причины; не превращать любое изменение отношений в автоматическую смену фактов.

PR #1 остаётся открытым; main не менялась и не сливалась.

## Руморные условия диалогов — 2026-11-13

- DialogueEngine теперь поддерживает `rumor_status:<id>:unverified|corroborated|disputed` и `rumor_confidence_at_least:<id>:<0-100>`.
- Условия читают только слухи, сохранённые у текущего собеседника; наличие слуха у одного NPC не делает его известным остальным.
- Независимая проверка не ослаблена: corroborate/challenge по-прежнему требуют claim другого NPC с directObservation и явной ссылкой на rumor ID.
- Валидатор проверяет синтаксис новых условий и диапазон уверенности.
- Добавлен тест полного цикла: получение слуха → скрытая/доступная ветка → независимое оспаривание → переключение диалоговой реакции и порога уверенности.
- Это связывает социальную сеть с авторингом диалогов, но не создаёт автоматически улики/озарения и не объявляет спорный слух ложным.

### Следующий шаг
1. Применить новые условия в диалогах Лоры, Джо и Евы с разными реакциями на один слух.
2. Проверить, что пересылка по цепочке снижает уверенность и не переносит проверку одного NPC другому.
3. После этого расширить проверку слухов на долговременные последствия между делами только для подтверждённых сюжетных событий.


## Продолжение: слухи запускают автономные поступки NPC

В ветке `refactor/foundation-quality-pass` добавлены условия `fromRumorId`, `fromRumorStatus`, `fromRumorConfidenceAtLeast` для `NPCRelationshipService`. Действие проверяет личную память инициатора; отсутствие доставки блокирует событие. В деле 002 появились действия `joe-reassures-thomas-after-threat` и `lora-questions-joe-about-threat`; Лора получает сообщение только если социальная сеть действительно передала ей слух (Джо может удержать сведения ради защиты Томаса). Валидатор и регрессионные тесты дополнены. Проверить Actions на последнем SHA перед слиянием; PR #1 остаётся открытым, не сливать автоматически.


## Продолжение — диалоги о поступках за кадром

Добавлены `NPCRelationshipService.hasCompletedInteraction(npcId, ruleId)` и диалоговое условие `npc_action_completed:<rule-id>`. В `case-002` Джо и Лора могут рассказать игроку о самостоятельных действиях лишь после их фактического выполнения; при одном лишь получении слуха реплика недоступна. Обновлены диалоги, валидатор и регрессионные тесты для каждого персонажа и сохранения/загрузки. Проверить свежий GitHub Actions для последнего HEAD; не сливать PR #1 без разрешения пользователя.


## Аудит проверки слухов и исправление CI

Проверка GitHub Actions на SHA `49ac5578` выявила 4 сбоя в тестах диалогов из-за неполных тестовых адаптеров `relationshipService`; исправлена безопасная optional-call проверка новых/существующих capability. Дополнительно в `NPCMemoryService` закрыт дефект: после пересказа слуха его исходный рассказчик не может подтверждать или опровергать его как независимый свидетель; замещённые версии показаний не принимаются. Дополнен тест Томас → Джо → Лора с независимым наблюдателем. Требуется проверить свежие CI после последнего SHA.


## Автономная проверка свидетельств — следующий этап

В `NPCRelationshipService` добавлен `investigatesRumorId`: после реального отложенного контакта со свидетелем вызывается `corroborateRumor`/`challengeRumor` только при наличии одного пригодного независимого непосредственного показания. В иных случаях результат `no_independent_evidence`; ничего не признаётся истинным автоматически. Результат сохраняется в `state.rules[ruleId].investigationOutcome`, извлекается через `getInvestigationOutcome` и доступен в диалогах по условию `npc_investigation_outcome`. Добавлен ответ Лоры про отсутствие независимого подтверждения. Регрессионные тесты проверяют задержку, независимую верификацию, недостаточное свидетельство и повторную загрузку. Проверить CI последнего коммита. PR #1 не сливать без решения пользователя.


## Продолжение: многоэтапное расследование Лоры

В автономные правила добавлены `requiresActionId`, `requiresInvestigationOutcome`, `requiresActionAgeMinutes`; они проверяют предыдущее действие того же NPC, его исход и время с момента выполнения. Лора после неподтверждённого слуха от Джо может позвонить Еве. Новое отношение `lora-eva-inquiry` и правило `lora-interviews-eva-about-threat` в `case-002`; новый диалог `lora_eva_followup_unverified`. Запрос к Еве не приравнивается к подтверждению без её непосредственного утверждения. Добавлены валидация и регрессии на последовательность действий и сохранение скрытой информации. Проверить последнюю GitHub Actions перед сообщением пользователю. PR #1 не сливать без разрешения.


## Семейная защита: Ева и Анна

Добавлены получательские условия `npc_action_received:<rule-id>` и метод `NPCRelationshipService.hasReceivedInteraction`. В `case-002` новое правило `eva-protects-anna-after-pressure`: после `eva-calls-anna`, при повышенном давлении на Анну и задержке по времени Ева звонит снова, повышая готовность Анны сотрудничать. Диалоги Анны и Евы содержат отдельные ветки после фактического контакта; скрытая информация не вытекает между персонажами. Исправлен излишне категоричный внутренний вывод Евы о пузырьке. Есть тесты диалогов и последовательности с сохранением, обновлён валидатор. Следующему исполнителю проверить свежий CI и не сливать PR #1 без разрешения владельца.


## Сюжетный блокер: слишком лёгкое признание Кейна

Обнаружен и устранён обход доказательств в `assets/data/cases/case-002/dialogues/rival.js`: ранее запрос `why` немедленно приводил к подробному признанию; теперь для него требуются `hasInsight:waiter_saw_poisoning` и `hasInsight:kane_stole_vial` одновременно. Игрок без этих показаний может завершить разговор и вернуться. Второй обход через `caught_in_lie → final_decision` также закрыт. Регрессионные тесты добавлены в `tests/dialogue-memory.test.mjs`. Следующему ИИ нужно проверить последний CI, затем продолжить Кейна только с правдоподобными действиями (не наделять задержанного способностью свободно связываться с прессой из допросной). PR #1 не сливать без разрешения.


## Реакция Кейна на обвинение

В `NPCRelationshipService` добавлены парные условия `fromDialogueId` и `fromDialogueNodeId`; факт проверяется по собственным `dialogueHistory` NPC, а не чужим данным. `case-002`: bond `kane-sergeant-procedure`, rule `kane-files-objection` после `dialogue-rival-full/accusation` (одноразовое служебное возражение). Кейн может обсудить событие в `kane_formal_objection` только после его исполнения. Улики не скрываются; изменяются доверие и сотрудничество. Валидатор и тесты с сохранением обновлены. Проверить свежий CI, PR #1 не сливать без разрешения.


## Динамические показания Кейна (2026-11-13)

В `assets/data/cases/case-002/dialogues/rival.js` создана промежуточная ветка `partial_return`, открывающаяся после `waiter_saw_poisoning`. Кейн признаёт возвращение в зал, но НЕ отравление; `claim` с `revisesClaimId: kane-left-before-poisoning` заменяет его старое алиби, не удаляя историю и не создавая полного признания. В `tests/dialogue-memory.test.mjs` проверены состояние `superseded`, `revisionOf`, версия 2, восстановление сохранения, отсутствие `full_confession_kane`. В валидаторе есть проверка связности `revisesClaimId`. На предыдущем HEAD `fc1d5318` CI был успешен; проверить свежий HEAD после документации. PR #1 без разрешения не сливать.


## Динамические вступления NPC (Kane stateful opening)

Добавлен `tree.entryRules: [{ condition, nodeId }]` в `DialogueEngine.startDialogue` с fallback на `tree.start`. Авторство `case-002/dialogues/rival.js`: сначала `hasInsight:full_confession_kane → post_confession_opening`, затем `has_claim:kane-admits-return-to-bar → revised_opening`, иначе `confrontation`. Валидатор теперь учитывает альтернативные стартовые узлы при проверке достижимости и проверяет корректность `entryRules`. Тесты охватывают первое интервью, ревизию с восстановлением сохранения, полный финальный этап и совместимость старых диалогов. Проверить актуальные GitHub Actions; PR #1 не сливать без указания пользователя.


## Следующий этап: контекстные вступления + исправление доказательственной цепочки

`DialogueEngine` теперь поддерживает `not:<condition>` и `case_has_claim:<npcId>:<claimId>` (записанное в деле активное свидетельство). В `case-002/dialogues/rival.js` полное признание через Томаса требует отсутствия его версии v2; при v2 можно использовать независимые материалы Лоры (`hard_evidence_kane`) и улику Джо (`kane_stole_vial`). У Томаса, Анны и Лоры появились `tree.entryRules` с актуальными вступлениями. Тесты проверяют блокировку слабого пути и альтернативу. CI сначала обнаружил регрессию: при новом вступлении Томаса пропадала возможность пересмотреть показания после запугивания. Исправлено в `b8775647`; [CI успешно](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43482394677). Новая версия `waiter-kane-at-poisoning-reconsidered` также ведёт к собственному вступлению. Сохранить main, не сливать PR #1 без разрешения владельца.

Поправка после предыдущего этапа: `93b46fc2` блокирует прежний путь полного признания Кейна также после пересмотра Томасом показаний под давлением (`waiter-kane-at-poisoning-reconsidered`); `21d4dfc3` добавляет соответствующий регрессионный тест и сохраняет альтернативу через независимые материалы Лоры. Ожидается проверка CI для актуальной вершины ветки.

## Последнее продолжение: обоснование пересмотра Томасом свидетельства
`assets/data/cases/case-002/dialogues/waiter.js`: при активной версии `v2` можно спросить о фотографии и восстановлении хронологии либо необоснованно обвинить Томаса в умышленной лжи. Обвинение снижает сотрудничество, фиксируется в памяти, распространяется как отдельный рассказ и ведёт к настороженному завершению беседы. При версии `reconsidered` Томас объясняет влияние угроз детектива; извинение повышает сотрудничество, но не восстанавливает отозванные факты. Тесты добавлены в `tests/dialogue-memory.test.mjs` (`08f2025b`). После коммита проверить свежий CI. PR #1 оставить открытым, main не трогать.

## Следующее продолжение — ответственное извинение (2026-11-14)
Реализовано `NPCMemoryService.getAccusationStatus()` и условие `accusation_status:<id>:pending|false|retracted|substantiated` в `DialogueEngine`, валидатор игровых данных расширен. После бездоказательного обвинения Томаса во лжи появляется отдельное контекстное вступление. Детектив может официально признать обвинение ложным: событие записывается, социально распространяется, однако сотрудничество и доверие не восстанавливаются мгновенно. При повторном визите Томас помнит извинение; повторно его начислить нельзя. Добавлен тест в `tests/dialogue-memory.test.mjs` с проверкой serializable state, реакции, слуха и отсутствия фарма. Дождаться CI на актуальном HEAD и отметить его в PR #1. main не изменять.

## 2026-11-14: доступ к фактам после извинения
Исправлена развилка `apology_acknowledged_opening`: она больше не блокирует все повторные разговоры с Томасом. После извинения детектив может вернуться к текущему свидетельству `v2` либо `reconsidered`; обвинение остаётся разрешённым и повторно не создаётся. Регрессионный тест `Thomas can return to factual testimony after an apology...` добавлен. Отдельно важно для следующей итерации: обещание `thomas-family-protection` сейчас выполняется при `full_confession_kane`, хотя признание само по себе не доказывает безопасность семьи. Требуется отдельное подтверждённое событие защиты, проверка жизненного цикла обещаний и миграция сохранений. Не объявлять защиту реализованной. PR #1 не сливать без разрешения.

Дополнение: `816f107e` скрывает повторное необоснованное обвинение `thomas-lied-about-poisoning` после его записи (`not:has_accusation`), в том числе когда после извинения игрок возвращается в ветку уточнённых показаний. Регрессионная проверка в `26439ddf`.

## 2026-11-14: подтверждаемая защита семьи Томаса
Исправлен критерий обещания `thomas-family-protection`: `full_confession_kane` больше его не выполняет. В `bartender_case2.js` после признания Кейна и **реально завершённого** автономного действия Джо по поддержке Томаса появляется возможность организовать временное укрытие семьи (`joe_arranged_safe_lodging`). Джо честно сообщает, что договорился о месте, но прибытие не подтверждено. Во встрече с Томасом появляется отдельное подтверждение фактического прибытия матери и связи с ней (`thomas_family_protected`); только это новое озарение выполняет обещание. Выдать подтверждение повторно нельзя. Тесты проходят цепочку и проверяют отсутствие преждевременного выполнения. Для старых сохранений **только pending** обещания с прежним критерием мигрируют при создании `NPCMemoryService` ещё до событий; уже завершённые исторические обещания намеренно не переписываются, чтобы не нарушить ранее начисленные эффекты — нужен отдельный дизайн ретроспективной коррекции. Пожалуйста, проверьте CI нового HEAD; не сливать PR #1 без разрешения.

CI выявил ошибку нового теста: `hiddenWhenUnavailable` убирает из `getAvailableAnswers()` недоступный вариант Джо, поэтому проверять нужно `undefined`, а не `isAvailable === false`. Исправление в `f8a53de4`, требуется проверить новый CI. Игровые сценарии до этого прошли синтаксис и валидацию.

## 2026-11-14: утечка первого укрытия и повторная защита
`bartender_case2.js`: после `joe_arranged_safe_lodging` и до `thomas_family_protected` детектив может неосторожно раскрыть Кейну сведения об укрытии. `joe_address_compromised` создаёт `thomas_family_address_exposed`, снижает доверие/готовность Джо и распространяет **только факт утечки**, не сам адрес, как социальное событие. Исходное укрытие перестаёт проходить проверку у Томаса. Джо создаёт другую договорённость `joe_emergency_relocation` → `joe_relocated_family_after_leak`, но обещание остаётся ожидающим. Томас подтверждает второй переезд в `family_safety_reconfirmed`; только тогда создаётся `thomas_family_protected` и выполняется обещание. Блокировка/восстановление покрыты тестом в `tests/dialogue-memory.test.mjs`. Важно: после **уже подтверждённой** безопасности текущая история не моделирует новую угрозу или повторное раскрытие; это отдельная будущая механика с проверяемым статусом безопасности. PR #1 не сливать без разрешения.

## 2026-11-14: подозрительный посетитель после защиты семьи
`bartender_case2.js`: только после `thomas_family_protected` Джо может сообщить о незнакомце, который спрашивал время выхода Томаса на смену, **не спрашивая адрес матери**. Это даёт `unknown_visitor_asked_about_thomas`, не угрозу и не раскрытие адреса. `journalist.js`: Лора проверяет запись, но не находит независимого подтверждения личности или связи с Кейном (`unknown_visitor_unverified`). Ветка доступна и из `greeting`, и из `lora_second_check_opening`; повторная выдача блокируется. Сохранённая безопасность семьи не отменяется от одного подозрения. Тесты покрывают оба вступления и отсутствие ложного события утечки. Следующая задача — найти действительно независимую проверку личности посетителя, которая может привести к разным результатам, но пока не объявлять существование агента Кейна. PR #1 остаётся открытым, main не менялась.

## 2026-11-14: динамические вступления Джо после утечки
В `bartender_case2.js` добавлены три приоритетных `tree.entryRules`: если утечка и защита уже подтверждена — `joe_after_protection_verified_opening` (составное условие двух insights), если второе укрытие организовано — `joe_after_relocation_opening`, если только утечка — `joe_after_leak_opening`. Они не блокируют возвращение к `greeting` и другим вопросам. Обычная подтверждённая защита **без утечки** не активирует эти вступления. Финалы `joe_address_compromised` и `joe_emergency_relocation` направлены в `end_bartender_guarded`: Джо больше не благодарит безусловно после риска для семьи. Валидатор поддерживает `all:hasInsight:A&hasInsight:B` в entry rules. Тесты проверяют весь переход и отсутствие ложной утечки. PR #1 открыт; `main` не менялась.

## 2026-11-14: второй источник для неизвестного посетителя
После `unknown_visitor_unverified` Джо проверяет журнал посетителей и находит запись «И. Руденко / проверка условий труда / заявка 27-Б» (`joe_found_inspection_entry`). Это запись самого бара, а не удостоверение личности. Только затем Лора сверяет 27-Б с опубликованным графиком городской инспекции: визит Ильи Руденко в тот же бар и день совпадает (`visitor_likely_inspector`). Персонажи **не утверждают прямое опознание** и не объявляют человека доказанным агентом Кейна или однозначно невиновным. Проверка доступна из обоих вступлений Лоры, одноразовая и не меняет статус защищённой семьи. Тесты добавлены; проверить CI актуального HEAD. PR #1 открыт, main не менять.

## 2026-11-14: последствия преждевременного вывода о посетителе

В деле 002 добавлен осознанный выбор после документальной сверки заявки 27-Б. Лора подтверждает только то, что инспектор Илья Руденко был назначен на визит в бар; это не устанавливает, что именно он стоял у стойки.

- Осторожный ответ фиксирует в долговременной памяти Лоры, что детектив сохранил вероятную версию вероятной (player_respected_visitor_uncertainty), и немного укрепляет отношения.
- Если детектив объявляет личность установленной, Лора возражает и публикует социальное сообщение detective-overstated-visitor-identity. Это запись о поведении детектива, а не новая улика о посетителе.
- После доставки сообщения Джо может обсудить поспешный вывод. Он напоминает, что лично видел посетителя, но не подтверждал его документы. Игрок может принять поправку или продолжить настаивать; обе реакции сохраняются в долговременной памяти Джо.
- Одноразовое озарение joe_challenged_overstated_visitor_identity не позволяет фармить повторные последствия. Социальное сообщение доступно только после фактической доставки.
- Добавлены регрессионные тесты осторожного и поспешного путей, включая задержанную доставку слуха и повторное посещение Джо.

Текущий кодовый HEAD: 8cbe7019e89dae7d442d3cb92dd4a4a94585e89a. Для него запущены Push CI и PR CI; проверить окончательный статус перед следующим изменением. Предыдущий HEAD 90a48a6fdd790944257f4419a2ad668889fa326b прошёл синтаксис, валидацию и unit tests. PR #1 открыт, main не изменять и PR не объединять без решения владельца.

Следующий логичный этап: дать игроку способ получить настоящее независимое опознание (например, через официальный первичный документ или личную проверку инспектора), сохраняя различие между назначенным визитом, фактическим присутствием и доказанной личностью. Не объявлять посетителя агентом Кейна или инспектором без прямого основания.

## 2026-11-14: официальная проверка отмены и очное опознание посетителя

В деле 002 продолжена цепочка заявки 27-Б. Теперь отдельно проверяются назначение визита, фактическое посещение и личность человека у стойки.

- Добавлена локация `labour_inspection_office` и NPC `labour_inspector` (Илья Руденко), доступный только для очного разговора.
- В официальном журнале инспекции есть первичная запись: визит Руденко был назначен, затем отменён в 15:40 из-за несчастного случая на фабрике; замена не назначалась. Осмотр журнала выдаёт `inspection_cancellation_record` и копию `inspection_cancellation_copy`.
- Только после нахождения записи Джо и официальной отметки об отмене инспектор подтверждает, что сам в бар не приходил и никого не направлял (`rudenko_denies_visit`).
- Удостоверение с фото и номером ИТ-0417 подтверждает личность самого Руденко сейчас, но отдельно оговаривается, что оно не доказывает его присутствие в баре в прошлом. Удостоверение выдаётся как `inspector_service_card`.
- Руденко соглашается приехать к Джо. При очном сравнении Джо уверенно исключает его как человека у стойки (`joe_rules_out_rudenko`), но не опознаёт неизвестного посетителя и не связывает его с Кейном.
- Игрок может аккуратно зафиксировать границы вывода либо без доказательств приписать посетителя Кейну; обе реакции попадают в долговременную память Джо.
- В `index.html`, реестр NPC/локаций дела и тестовый harness добавлены новые данные. Добавлены два регрессионных теста: полная цепочка и запрет получать отрицание инспектора только из первоначальной записи бара.

Проверка актуального HEAD `25e4d926220cf91d0eab3f9b735257a2d8892226`: синтаксис и game-data validation успешно; **170/170 unit tests, 0 failures**. [Push CI](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43562631902) · [PR CI](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43562636651).

PR #1 остаётся открытым, `main` не изменена. Не объединять без решения владельца.

Следующий этап: расследовать, кто использовал имя инспектора. Не добавлять автоматическую связь с Кейном. Нужны отдельные независимые линии: описание внешности от Джо, проверка возможного доступа к номеру заявки/служебным данным, сопоставление времени и маршрута, а также проверка версии о случайном посетителе. Важно, чтобы отсутствие доказательств оставалось отдельным результатом, а не автоматически превращалось в доказательство заговора.

## 2026-11-14: описание неизвестного посетителя и независимый маршрутный след

Продолжено расследование после очного исключения Руденко. Новая ветка не раскрывает личность посетителя и не связывает его автоматически с Кейном.

- После опознания Джо может дать описание: мужчина моложе и ниже Руденко, в тёмном пальто, с повязкой/следом на правой руке; свидетель прямо предупреждает, что не запомнил лицо достаточно хорошо для фотоопознания (`unknown_visitor_description`).
- По этому описанию открывается разговор с Павлом Соколовым, кондуктором ночного трамвая №4, в новой локации `tram_depot`.
- Кондуктор сверяет путевой лист: трамвай задерживался у остановки возле бара около 22:15; пассажир в тёмном пальто с повреждённой правой рукой вышел у старой текстильной улицы. Кондуктор не видел его в баре и не знает имени.
- Выдаётся улика `tram_route_entry` и insight `tram_passenger_route_corroboration`. Это независимая временная/маршрутная зацепка, не опознание и не доказательство того, что пассажир и посетитель — один человек.
- Игрок может сохранить границы вывода или преждевременно объявить совпадение установленным; выбор фиксируется в долговременной памяти кондуктора.
- Добавлены два теста: открытие маршрутной проверки только после описания Джо и сохранение неопределённости после получения путевого листа. NPC/локация/диалог зарегистрированы в деле и загружаются через `index.html`.

Проверка HEAD `0a89777270c0f0b95a80b36bcbc4b3364daee420`: **172/172 unit tests, 0 failures**; синтаксис и game-data validation успешны. [Push CI](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43563069766) · [PR CI](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43563074299).

PR #1 остаётся открытым, `main` не менялась, merge не выполнять без разрешения владельца.

Следующий этап: проверить маршрут у старой текстильной улицы и доступ к заявке 27-Б. Ищите независимые следы (сменные ведомости, записи дежурного/проходной, транспортные журналы), но не превращайте общие совпадения в установление личности. Дайте возможность подтвердить, опровергнуть или оставить версию неопределённой; зафиксируйте последствия поспешных обвинений.

## 2026-11-14: проверка старой текстильной фабрики

Продолжено расследование маршрутной зацепки трамвая №4. Новая проверка сужает одну конкретную версию, но не устанавливает личность неизвестного.

- Добавлена локация `old_textile_mill` и NPC Степан Орлов, ночной сторож фабрики (`mill_watchman`).
- В локации есть объявление о закрытии фабрики на ремонт (`mill_gate_notice`); оно подтверждает закрытие, но прямо предупреждает, что не доказывает невозможность незаконного проникновения.
- После получения `tram_passenger_route_corroboration` можно показать сторожу описание пассажира и сверить журнал смены.
- Журнал сообщает: боковые ворота опечатаны в 21:50 после замены замка, утром пломба цела; зарегистрированных посетителей нет. Выписка `mill_shift_extract` даёт insight `mill_gate_seal_intact`.
- Сторож подчёркивает пределы: запись исключает проход через конкретные боковые ворота при целой пломбе, но не устанавливает местонахождение человека на всей улице, не опознаёт его и не доказывает отсутствие связи с фабрикой.
- Осторожная фиксация и чрезмерный вывод имеют разные ответы и долговременные теги памяти (`player_respected_record_scope`, `player_overstated_factory_record`).
- Добавлены два регрессионных теста: условная доступность сверки журнала и запрет превращать локальную запись ворот в вывод обо всём районе. NPC, локация, предметы и диалог зарегистрированы; скрипт загружается из `index.html`.

Проверка HEAD `25d1a04a1ac282ed30ba1e31daca45a567e8fa53`: **174/174 unit tests, 0 failures**; синтаксис и game-data validation успешны. [Push CI](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43564011383) · [PR CI](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43564014507).

PR #1 остаётся открытым, `main` не менялась, merge не выполнять без разрешения владельца.

Следующий этап: расширить поиск по старой текстильной улице за пределы фабричных ворот. Проверить муниципальный ночной журнал/дежурную будку или соседнее заведение, где могли видеть направление движения; дать независимую версию, способную подтвердить или опровергнуть маршрут трамвая. Не раскрывать личность только по совпадению одежды или повязки.

## 2026-11-14: ночная закусочная и независимое воспоминание о посетителе

Продолжено расследование неизвестного посетителя. Добавлена отдельная линия свидетельства, которая может совпадать с описанием Джо, но не подтверждает личность пассажира трамвая.

- Добавлена локация `night_diner` — круглосуточная закусочная «У последнего трамвая» и NPC Элеонора Брукс (`diner_owner`). Она доступна для очного разговора; её график ограничен допустимыми часами 0–23.
- Диалог открывается только после получения `unknown_visitor_description`. Элеонора вспоминает мужчину с правой рукой под столом и кофе у окна, но не видела его лица достаточно хорошо, чтобы опознать.
- Она оценивает время примерно в десять вечера по часам, которые отстают. При уточнении выясняется, что она не видела, как посетитель уходил, и не знает направления.
- Выдаётся `diner_cash_slip`: чек на кофе с отметкой 22:03. Время кассового аппарата не сверено, чек не именной и не устанавливает личность покупателя.
- Добавлены insights `diner_possible_matching_customer` и `diner_time_unverified`. Игрок может сохранить совпадение как гипотезу или преждевременно объявить, что это пассажир трамвая; выбор отражается в долговременной памяти Элеоноры.
- Добавлены два регрессионных теста: доступность разговора только после описания Джо, выдача чека, неопределённость времени/направления и реакция NPC на поспешное отождествление.
- Первоначально CI обнаружил некорректный час 24 в графике NPC. Исправлено на валидный диапазон 0–23; актуальные проверки прошли.

Проверка HEAD `6e212a3f2e18a7bd3211d2c590b14246f60a2286`: **176/176 unit tests, 0 failures**; JavaScript syntax и game-data reference validation успешны. [Push CI](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43565063325) · [PR CI](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43565066507).

PR #1 остаётся открытым; `main` не менялась, merge не выполнять без разрешения владельца.

Следующий этап: отдельная проверка телефонной будки/городской телефонной линии. Не предполагать, что публичная будка сохраняет журнал звонков: искать реалистичный источник данных (телефонная станция, дежурный оператор, служебная заявка о неисправности), либо честно оставить содержимое звонка недоступным. Связать время только после калибровки часов и независимого источника; не выводить личность звонящего из одного факта использования телефона.

## 2026-11-14: телефонная будка и архив городской станции

Добавлена новая линия расследования, основанная на реальном ограничении архивных данных: уличная будка не хранит журнал звонков, а станция не записывает содержание обычных местных разговоров.

- Добавлена локация `textile_phone_booth` с объектом `public_telephone_booth`. Осмотр таблички даёт `textile_street_phone_line` — идентификатор обслуживающей линии, но не журнал звонков.
- Добавлена локация `telephone_exchange` и NPC Марта Вейл (`telephone_operator`) с диалогом `dialogue-telephone-operator`.
- Запрос в архив открывается только при наличии двух независимых зацепок: `diner_possible_matching_customer` и `textile_street_phone_line`.
- Марта находит служебную карточку междугороднего запроса с линии текстильного района: 22:18 по сверенным служебным часам, направление — Восточный узел. Поле номера абонента утрачено; отметки об успешном соединении нет.
- Улика `telephone_exchange_slip` и insights `telephone_exchange_request_record`, `telephone_time_calibrated` не устанавливают личность звонившего, номер вызываемого абонента, конкретную будку или факт состоявшегося разговора.
- Осторожная фиксация границ документа и поспешное приписывание запроса посетителю закусочной вызывают разные реакции Марты и сохраняются в её долговременной памяти.
- Добавлены два теста: условная доступность проверки архива, выдача карточки и калиброванного времени, запрет приписывать запрос конкретному свидетелю. В тесте исправлена проверка формулировки «с номером абонента»; повторный CI зелёный.

Проверка HEAD `9f95689e6b7dd655e993abc8bcc2d46f9d064f44`: **178/178 unit tests, 0 failures**; syntax и game-data reference validation успешны. [Push CI](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43565714927) · [PR CI](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43565719900).

PR #1 остаётся открытым, `main` не менялась, merge не выполнять без разрешения владельца.

Следующий этап: проверить, можно ли независимым способом установить, что именно телефонная линия текстильной улицы использовалась в конкретный момент. Ищите только реалистичные источники (техническая заявка о линии, журнал дежурного, свидетель у будки); не восстанавливайте номер адресата из отсутствующей карточки. Сопоставьте 22:18 с часами закусочной только как приблизительную хронологию, пока нет калибровки кассового времени. Затем расширяйте доску расследования/версии, если текущая система заметок и улик действительно поддерживает её без фальшивой механики.

## 2026-11-14: техническая проверка телефонной будки Т-17

Продолжена телефонная линия расследования. Добавлена независимая техническая запись, которая сужает одну конкретную версию, но не объясняет источник междугороднего запроса.

- Добавлена локация `telephone_maintenance_depot` — ремонтная мастерская телефонной сети, NPC Генри Кларк (`line_technician`) и диалог `dialogue-line-technician`.
- После получения `telephone_time_calibrated` детектив может запросить наряд по будке Т-17 на текстильной улице.
- Наряд `booth_t17_maintenance_ticket`: нестабильный контакт зафиксирован в 21:55; контрольный вызов с Т-17 не прошёл в 22:05; контакт восстановлен, повторная проверка проведена в 22:41.
- Запись относится только к аппарату Т-17. Она не доказывает полное отключение всех линий района и не указывает, с какого аппарата поступил междугородний запрос станции в 22:18. Другой аппарат района остаётся возможным источником.
- Добавлены insights `booth_t17_fault_window` и `booth_t17_not_confirmed_source`. Осторожное ограничение вывода и чрезмерное обобщение приводят к разным реакциям и сохраняются в долговременной памяти техника.
- Добавлены два регрессионных теста: условный доступ к наряду после калиброванной отметки станции и запрет распространять неисправность одной будки на весь район.

Проверка HEAD `fafc1c71ee2ca489c98f945bdaa0fc1bfa7ab907`: **180/180 unit tests, 0 failures**; JavaScript syntax и game-data reference validation успешны. [Push CI](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43566446702) · [PR CI](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43566451606).

PR #1 остаётся открытым; `main` не менялась, merge не выполнять без разрешения владельца.

Следующий этап: использовать запись Т-17 как проверку конкретной версии, но не назначать её источником запроса. Найти независимый способ проверить, был ли другой общественный аппарат в районе доступен около 22:18 (например, журнал ремонта соседнего аппарата или свидетель, который видел использование другой будки). Затем аккуратно связать техническую хронологию с доской заметок/уликами, только если интерфейс уже умеет показывать связанные и противоречащие доказательства.


## 2026-11-14: пользовательские версии на доске расследования

Добавлена первая полноценная механика **рабочих гипотез**, без автоматического вынесения вердикта:

- Игрок в боковой вкладке «ДОСКА» создаёт собственную версию событий, редактирует её и может отклонить, не удаляя историю.
- К версии можно прикрепить уже собранную улику, запись из журнала показаний (в том числе архивную, с явной пометкой) либо собственное непроверенное допущение.
- У каждой связи игрок задаёт оценку: «поддерживает», «противоречит» или «требует проверки». Игра не выводит из этого истинность версии.
- Добавление, редактирование, прикрепление, удаление связей и отказ от версии образуют историю изменений; рабочие версии восстанавливаются при загрузке.
- Всё хранится в существующем boardData; старые сохранения без hypotheses поддерживаются. Кнопка сброса размещённых улик сохраняет гипотезы (сбрасывает именно слоты улик).
- Проверки в `tests/board-hypotheses.test.mjs` включают изменение версии, отклонение, повторные связи и миграцию старого сохранения.

Важное ограничение: оценка «за/против» субъективна, её вручную выставляет детектив. Не вводить автоматическое раскрытие скрытых истин, засчитывание расследования или изменения отношений NPC по одному только тексту гипотезы. Возможный следующий этап — улучшить поиск среди большого числа версий и проверку противоречий по документально подтверждённым источникам; авторская интерпретация остаётся свободной.

PR #1 оставить открытым, `main` не менять и не сливать без разрешения владельца.


### Дополнение: изоляция гипотез по делам и пересмотренные показания

- `InvestigationBoard.caseId` привязывает доску к активному расследованию: при открытии другого дела очищаются слоты и рабочие версии без восстановления старых улик в инвентарь нового дела.
- При обычной загрузке прежнего дела информация не очищается; старые сохранения без `caseId` принимают идентификатор активного сохранённого дела.
- Связи с заменёнными показаниями остаются в истории гипотез, но помечаются как пересмотренные; такие показания больше нельзя выбирать для новых связей. Это не делает новую версию автоматически истинной.
- Регрессионные тесты покрывают переключение дел, продолжение и миграцию сохранений. Следующий инженерный шаг: ручная браузерная проверка кнопок и мобильной боковой панели; затем расширить источники версий записями из заметок, сохранив происхождение доказательств.


## 2026-11-14: аудит происхождения показаний в рабочих гипотезах

`InvestigationBoard.reviewHypothesisSources(id, statements)` строит **подсказки о качестве источников**, а не о правильности версии. В UI добавлен блок «Проверка источников» рядом с каждой гипотезой:

- `directObservation === true` показывается как *заявлено личное наблюдение*. Отсутствие такого флага означает «способ получения сведений не установлен», а НЕ автоматически слух.
- Две ссылки на показания одного NPC помечаются как не независимые источники.
- Совпадающие `corroboratesRumorIds` / `refutesRumorIds` помечаются как ссылки на общий слух, который нельзя считать двумя независимыми подтверждениями.
- Если ссылка указывает на заменённую или недоступную запись, показывается предупреждение. Сама связь сохраняется для истории.
- Никаких новых скрытых фактов, доказательств в инвентаре, автоматических обвинений или вердиктов не выдаётся.
- Дополнен тест `tests/board-hypotheses.test.mjs` на независимость, общий слух, пересмотренную запись и отсутствие автоматического вывода.

Важно для дальнейшего повествования: `directObservation` — метаданные заявления, а не гарантия правдивости. Два разных NPC также не гарантируют независимость, если оба пересказывают один первоисточник. Следующий шаг: вручную проверить страницу на узком экране и затем добавить в отдельном сюжетном кейсе осмысленные варианты проверки первоисточника, не переписывая чужие слова задним числом.


## 2026-11-14: хронология и реконструкция алиби

- На доске расследования добавлен раздел «Хронология улик»: он показывает временные факты только из уже обнаруженных документов; сравнение отметок сообщает разницу во времени и предупреждает о разных scope. Запись о запросе станции не устанавливает личность звонившего или конкретный аппарат.
- Добавлена ручная реконструкция алиби: игрок записывает персонажа, место, временной интервал, точность (точное/приблизительное) и ссылку на реально обнаруженное показание или улику. Ссылки проверяются по доступным источникам; повторы и некорректные интервалы отклоняются.
- Пересекающиеся интервалы для одного персонажа и разных мест помечаются как требующие проверки. Это не вердикт о лжи.
- Следующий слой использует существующее правило CONFIG.time.costs.travel (сейчас 20 минут на любой переход между разными локациями): если между двумя непересекающимися версиями меньше времени, чем стоит обычный переход, UI показывает предупреждение. Это только минимальная проверка временного бюджета; географический маршрут и реальная длительность между конкретными точками пока не моделируются.
- Реконструкции сохраняются в boardData, миграция старых сохранений поддерживается; данные очищаются при переключении на другое дело.
- UI добавлен в assets/js/ui/boardUI.js; логика в assets/js/systems/board.js; регрессии — tests/board-hypotheses.test.mjs.
- В CI на промежуточном коммите была одна ошибка теста из-за сравнения пустых массивов из разных VM realms через deepStrictEqual. Исправлено на проверку длины; повторный прогон успешен.
- Последний проверенный HEAD: 0aaa059ea37b1df87c42a791bf777f40f8676976. GitHub Actions Quality checks: [успешно](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43570115932): JavaScript syntax, game-data validation, **190/190 unit tests**, 0 failures.
- PR #1 открыт; main не менялась и не должна сливаться без явного разрешения владельца.

Следующий шаг: добавить к алиби проверку доступности конкретной локации в указанное время (часы работы и подтверждённые ограничения доступа), не считая закрытую дверь абсолютным доказательством отсутствия человека. После этого проектировать явный граф переходов/маршрутов для конкретных локаций; не использовать расстояния между mapPosition как реальные маршруты и не выводить путь из прямой линии на карте. Затем проверить доску в браузере вручную, включая сохранение/загрузку, мобильную ширину и реальные сценарии дела №2.


## 2026-11-14: advisory access restrictions in alibi review

- `InvestigationBoard.reviewAlibiAccessRestrictions(knownLocations)` reads only locations supplied by the UI from the detective's visited-location set.
- If a visited location declares `requiresItem`, the alibi review adds `investigator_access_gate`: the detective needs a special authorization to inspect it. The message explicitly states that this is a player/investigation access rule, not proof that an NPC could not be there or enter another way.
- The finding is advisory only. It does not invalidate alibi claims, generate evidence, accuse anyone, or disclose requirements for undiscovered locations.
- `BoardUI` includes these findings beside opening-hours and travel-time warnings.
- Regression coverage: known vs undiscovered locations, special access requirement, explicit non-proof wording, and save/load persistence in `tests/board-hypotheses.test.mjs`.
- Code commits: `0a1eecc` (logic), `095aa6d` (UI), `c626dd6` (test). Latest code HEAD `c626dd670d97b24d04ac0904641555a781a958eb` passed GitHub Actions Quality checks: syntax, game-data validation, **192/192 unit tests**, 0 failures ([run 43570870734](https://github.com/DoctorStrangeSH/GhostSignal/actions/runs/43570870734)).
- PR #1 remains open; do not merge or modify `main` without the owner's explicit instruction.

Next: implement an explicit, case-authored route graph (edges with travel minutes and access notes), not distances inferred from map coordinates. Route checks must be scoped to known/visited places and should explain assumptions; keep opening hours, investigator authorization, physical access, and actual NPC presence as separate concepts. Then add a case-002 route graph grounded in its narrative and test route reachability, travel-time budget, unavailable/undiscovered paths, and legacy-save behavior.


## 2026-11-20: матрица концовок двух текущих расследований

- Добавлен runtime-тест всех шести исходов: нераскрытое, частичное и идеальное завершение для case-001 и case-002.
- Проверены независимые условия идеальных концовок, пороги улик для частичных исходов и запрет подмены признания простым количеством находок.
- Проверено, что ending registry одного дела не влияет на другое.
- Quality checks: **517/517 PASS**, syntax 110 JS-файлов, game-data validation PASS.
- Следующий обязательный этап: пройти реальные браузерные маршруты обоих дел до каждой концовки. Скриншотный Visual smoke не считается заменой полного прохождения. Case-003 пока не создавать.


## 2026-11-20: active dialogue save/resume

- Active dialogue is now included in the quick-save snapshot as `dialogueData`, bound to the active case.
- `DialogueEngine` serializes the current node and transcript and restores only if the dialogue/NPC/node identifiers resolve against authored game data. Dynamic evidence and contradiction reactions rebuild their answer lists from trusted dialogue definitions.
- Restore does not re-run dialogue effects, duplicate NPC memory visits, or advance game time. CallInterface restores the connected conversation UI without ringing.
- Player answers and evidence/contradiction prompts are included in the transcript. NPC call/chat now resolves case-specific dialogue overrides, including case-002's bartender.
- Automated validation: **531/531 tests PASS**, syntax 110 JS files PASS, game-data validation PASS (Quality checks run `44801778381`).
- Visual smoke: PASS (run `44801778067`). Browser reload scenarios remain a manual verification item.
- Work remains on branch `feat/save-schema-migrations`; PR #128 remains open; `main` is untouched.

Next: finish CI/Visual smoke, then manually verify reload during a normal question, an evidence reaction, and case-002 bartender dialogue. After that, proceed to cross-case state isolation and save migration recovery checks.


## 2026-11-23: PR #178 merged — responsive audit and modal FIFO

- PR #178 merged into `main` with squash commit `00e559501c6b56a6a419b11d64bc34eb23a667f2`; tested PR head `d7c75dad0f5b6a00dcadf0e2d6298a633accb8d6`.
- All four workflows passed on that exact head: Quality checks, Responsive audit, Visual smoke, Thomas promise acceptance.
- Mobile investigation toolbar sizing is consolidated in `assets/css/responsive.css`, the stylesheet loaded after `layout.css`; map/wait/hint labels and the full-width abandon action are covered by responsive browser assertions.
- EventController pending modal payload is a FIFO array; queued windows are advanced only after Bootstrap `hidden.bs.modal`. Disposal clears pending payloads; dispose/rebind lifecycle has regression coverage.
- Existing save/resume infrastructure is present: SaveController stores `dialogueData`; app restore validates case ID and active NPC dialogue ID; DialogueEngine and CallInterface have dedicated save/resume tests. This is not yet proof of full application reload acceptance.
- Next task: add/verify full app-level browser acceptance for interrupted calls across reload, preserving exact NPC, case-specific dialogue ID, current node and transcript without replaying memory/time/relationship effects. Also verify stale/cross-case snapshots are rejected.
- Do not serialize transient modal notification FIFO into save data. Persist only the authored active dialogue snapshot already represented by `dialogueData`.
- Keep the two existing investigations as the release scope; do not start case-003 before both are manually accepted and 1.0 checklist is closed.

## 2026-11-24: PR #179 merged — modal UX and accessibility

- PR #179 merged into main with squash commit 7eda2cb19b2284f2a7883adab36d9f4f234d0283; tested PR head 1cf5eff6753f0ceb266481fcadb4dbdc16caa0aa.
- All five workflows passed on that exact head: Quality, Responsive Audit, Visual Smoke, Thomas Promise Acceptance, Modal UX Audit.
- Long modal content is constrained to viewport height using 100dvh; .modal-body is a flex scroll region so the header and footer remain reachable.
- Universal modal now has aria-labelledby="modal-title"; close button has Russian accessible label «Закрыть окно».
- Modal UX Playwright audit covers 320×720, 390×844, 1440×900, long content scrolling, header/close bounds, horizontal overflow, and Escape close.
- Next: audit Tab/Shift+Tab focus containment and restoration, Escape policy for important narrative dialogs, and rapid 5–10 modal event delivery in browser (FIFO unit coverage already exists).
- Then verify full application reload/resume for interrupted conversations without replaying memory/time/relationship side effects. Keep release scope to the two current cases; do not start case-003 until 1.0 acceptance is complete.


## 2026-11-24: PR #180 — продолжение проверки восстановления и модалок

- Branch: `test/modal-keyboard-focus-audit`; PR #180 открыт, main не затронута.
- Добавлен `tests/app-dialogue-restore.test.mjs`: проверяет разрешённое восстановление активного разговора и отбрасывание устаревшего/cross-case/cross-dialogue snapshot; также проверяет очистку snapshot при отказе CallInterface.
- Playwright Visual Smoke теперь сравнивает полный DialogueEngine snapshot и видимый транскрипт до/после reload.
- Modal keyboard audit проверяет Tab/Shift+Tab, фокус на корне модалки, Escape и возврат фокуса.
- Modal queue audit проверяет 10 сообщений в FIFO на трёх размерах viewport.
- Добавлен `tests/app-dialogue-restore.test.mjs` с пятью сценариями: валидное восстановление, старый case, неверный dialogue ID, отсутствующий диалог NPC и отказ CallInterface. Скрипт входит в `node --test` через стандартный `npm test`.
- На текущем PR head созданы все пять workflow: Quality, Responsive, Visual Smoke, Thomas Promise Acceptance, Modal UX. Все пять пока `queued`; не объявлять их успешными. Проверить завершение на одном SHA перед merge.
- Не сериализовать transient modal FIFO; сохранять только активный разговор через `dialogueData`.
- Не начинать третье дело до ручной приёмки обоих текущих расследований и release checklist 1.0.


## 2026-11-24: Bootstrap opening race fixed in PR #180

- Found an opening-transition race: Bootstrap dispatches `show.bs.modal` before the modal receives `.show`; class-only queue detection could miss rapid narrative events in this interval.
- EventController now tracks `modalIsShowing` from `show.bs.modal`, clears it on hide/hidden, and queues new events while opening.
- `dispose()` unregisters the new show listener and resets the transition state.
- Added a focused unit regression that simulates Bootstrap's pre-`.show` transition state; existing Playwright queue audit sends 10 events synchronously and asserts FIFO/no loss on 320/390/1440 px.
- CI status on the prior PR head was queued. Re-check all five workflows on the new head; do not merge on queued checks.


- Added a strict CallInterface resume event assertion: only `call:connected` with `resumed: true` may be emitted; resume must not replay call-start or dialogue/TTS side effects.


## 2026-11-24: PR #180 — явная политика закрытия сюжетных модалок

- Последний кодовый commit на момент этой записи: a55cca7ce94bc14a1d7399bc289ab37a810c75b4. Затем обновлены Roadmap/Handoff; после документационных коммитов проверить CI на новом итоговом head.
- В EventController добавлен параметр dismissible: обычные окна закрываются как раньше; dismissible: false блокирует Escape и backdrop click и скрывает крестик.
- Добавлен unit-тест на блокировку Escape/backdrop для обязательного окна и сохранение Escape для обычного.
- Добавлен Playwright аудит scripts/modal-dismissal-audit.mjs и шаг в Modal UX workflow.
- Пока не помечать конкретные игровые окна как non-dismissible, пока не проверены все вызовы modal:show; не превращать все окна в ловушки.
- CI на новом head ещё не подтверждён. Следующий шаг: проверить Actions, затем аудитировать вызовы модалок и пометить только действительно обязательные решения; далее проверить сохранение доски дедукции и гипотез.
- main не затронута; PR #180 остаётся открытым. Не начинать case-003 до завершения 1.0 acceptance.


## 2026-11-24: PR #180 — восстановление доски и инвентаря

- SaveController уже сохраняет boardData; App восстанавливает его и назначает активное дело. Не создавать параллельный persistence layer.
- В board.js fromJSON теперь восстанавливает evidenceOnBoard только из занятых валидных слотов. Устранены stale IDs, дубликаты и предметы, не являющиеся уликами.
- Inventory получил reconcileBoardEvidence(); App вызывает его после восстановления доски. Улика остаётся во владении игрока (items), но не отображается как свободная улика для повторного размещения.
- Добавлен tests/board-persistence.test.mjs с round-trip, corrupt snapshot, counters, case reset и inventory reconciliation.
- Последний кодовый commit: a643ed2385981925cffb8e2d5fd011f953ee2dd1. CI на этом SHA пока не подтверждён.
- Следующий шаг: проверить Quality/Responsive/Visual Smoke/Thomas Promise/Modal UX CI; затем Playwright acceptance полного цикла clue placement/save/reload на 390×844 и 1440×900. Далее проверить гипотезы/альтернативы/историю и алиби.
- PR #180 остаётся open, main не изменена. Не начинать case-003 до закрытия 1.0 acceptance.


## 2026-11-24: PR #180 — browser acceptance для сохранения доски

- Добавлен scripts/board-persistence-audit.mjs; он запускается после visual-smoke в .github/workflows/visual-smoke.yml.
- Проверяемые viewport: 390×844 и 1440×900.
- Сценарий очищает detective_archive_* только один раз на изолированный browser context. sessionStorage marker сохраняет тестовое состояние между reload; это важно, иначе сам тест стирал бы save на каждом перезапуске страницы.
- Полный путь: case-001 → добавить guest_book → поместить в slot-1 → создать hypothesis + link → quickSave → reload → проверить slot/evidenceOnBoard/items/evidence pool/hypothesis link → снять улику → убедиться, что она вернулась в пул → quickSave + reload → проверить удаление.
- Дополнительно: перейти в case-002 и проверить, что улики, гипотезы, алиби и предметы case-001 не перетекают в новое дело; сохранить и перезагрузить case-002.
- Последний кодовый commit: d1fea608a46513b1f9bdc507b41f8e7651674c8. На нём пять workflow запущены, но все jobs ещё queued. CI не считать успешным.
- PR #180 остаётся открытым; main не затронута. Следующий шаг — дождаться и проверить все пять workflow на одном SHA, затем исправить падения и повторить проверки.
- Не начинать case-003 до ручной приёмки обоих расследований и release checklist 1.0.


## 2026-11-24: PR #180 — расширение browser acceptance доски

- Проверены фактические selectors BoardUI: board slot uses `.board-slot[data-slot-id]`; clue title is `.slot-evidence-name`; evidence pool item uses `data-evidence-id`. `#loading-screen` is dynamically created by LoadingScreen and removed after bootstrap, so the wait is valid.
- Проверены реальные данные case-001: `guest_book` exists in objects.js and is a takeable evidence item.
- Browser audit now creates a base hypothesis, links guest_book, creates an alternative hypothesis, revises the base title and checks that title, history, alternative group and alternative history survive a full reload.
- Browser audit also creates a sourced approximate alibi claim tied to guest_book and checks precision/uncertainty after reload.
- Existing checks retained: mobile 390×844 and desktop 1440×900; board clue and inventory reconciliation; remove clue → save → reload; case-001 → case-002 isolation → save → reload.
- Latest code commit: 2fd538544f106a7abe60355daf2dbf2bd65eb6f9. Previous observed head af7e2d45d2d8ae829cd5bf434d7979f38d2407de had four workflows queued; for the new SHA workflow runs had not yet appeared at the time of this handoff. Do not report CI PASS.
- PR #180 remains open and `main` is untouched. Next: inspect Actions/logs on the new head, fix any confirmed failures, then add/check source-inquiry and witness-statement history UI acceptance and complete two-case manual acceptance.


## 2026-11-24: PR #180 — witness provenance / source inquiry acceptance

- Extended `scripts/board-persistence-audit.mjs` with an end-to-end browser flow: create a rumor-origin statement from the porter (`directObservation: false`, linked rumor ID), create a separate direct observation from the bartender, attach the rumor statement to a player hypothesis, start the source inquiry through the actual UI button, add the witness statement as a lead through the form, and close it with a detective-authored conclusion.
- After full reload, the browser audit checks the closed inquiry, lead source, conclusion, and accurate restoration of both witness provenance flags / rumor references. Existing board, hypothesis revision/alternative, alibi, clue inventory reconciliation, removal, and cross-case checks remain.
- Added `tests/source-provenance.test.mjs`: unverified rumor origin, direct-observation metadata, unknown rumor rejection, missing-source rejection, duplicate-lead rejection, inquiry closure, and board/NPC-memory round trip.
- Latest code SHA: `ffa8e9a69af39edf33dffe0c3570954a6bc70a87`. PR #180 remains open; `main` is untouched. CI runs had not yet appeared for this new SHA at last check; five workflows on the previous head were queued. Do not report PASS until all five pass on the same latest SHA.
- Next: confirm Actions results; then inspect authored dialogue claims in both cases for source independence, revisions and contradictions, and add targeted regressions for any concrete defects.

## 2026-11-24: PR #180 — source independence and authored testimony coverage

- Domain guard: source-inquiry statement leads require `directObservation === true`, must come from an NPC other than every origin witness of the rumor, cannot reuse a witness already represented by another statement lead, and cannot carry `referencesRumorIds` for the same rumor. A person who personally heard a retelling is not firsthand evidence of the underlying event.
- New inquiries persist `originSources` snapshots (statement ID, NPC ID/name, observation flag). Statement leads persist NPC identity and observation metadata. Legacy open inquiries derive origin witnesses from their hypothesis-linked statements when the snapshot is absent.
- Board UI explains the independence rule, shows who supplied each statement and whether it is firsthand, and filters the selector to eligible firsthand witnesses.
- Added 19 material claims across all five case-001 dialogue packs. Case-002's existing rumor retelling by Joe remains explicitly secondhand (`directObservation: false`, `referencesRumorIds`); previously unmarked firsthand claims by Joe, Kane and Thomas are now explicit.
- Added `tests/case-testimony-provenance.test.mjs`; expanded `tests/source-provenance.test.mjs` for same-witness rejection, secondhand-retelling rejection, independent firsthand acceptance, metadata restoration, and legacy inquiry fallback. Expanded `scripts/board-persistence-audit.mjs` to verify UI eligibility and persisted witness provenance.
- Updated `docs/CASE_PACK_AUTHORING.md` with the claim schema and authoring rules.
- Historical code checkpoint: `f3fec70f1489823eb3375db0731e1e4824781df1`. PR #180 remains open; `main` is untouched. Current Actions lookups return seven queued jobs with no assigned runner; do not claim CI PASS.
- Next: obtain Actions results on the latest head, fix any failures, then perform an actual playthrough acceptance of both cases to ensure the authored claims are emitted when dialogue nodes are reached.

## 2026-11-24 continuation — dialogue claim integration and per-rumor source eligibility

- Added `tests/dialogue-claim-integration.test.mjs`: instantiates the real DialogueEngine in a VM with a minimal memory-service spy; verifies claim registration when the testimony node is reached, stable dialogue/node IDs, and no duplicate write on leaving the node.
- Added `.github/workflows/quality-gate.yml` for PRs, pushes to `test/modal-keyboard-focus-audit`, and manual dispatch. It runs `npm run build` (syntax check, data validation, all Node tests) and Playwright browser persistence/visual smoke audits.
- Refactored `BoardUI._renderSourceInquiries`: eligible witness choices are now computed per rumor inquiry, rather than globally across all rumor chains. A firsthand claim tied to rumor A can still be considered for rumor B if it is not part of B's source chain.
- Expanded browser acceptance with two distinct rumor chains and a cross-rumor firsthand statement; expanded source provenance tests to cover same-chain rejection and different-chain eligibility.
- Latest edits touch `assets/js/ui/boardUI.js`, `tests/dialogue-claim-integration.test.mjs`, `scripts/board-persistence-audit.mjs`, `tests/source-provenance.test.mjs`, and `.github/workflows/quality-gate.yml`.
- CI has not been confirmed: the available PR workflow-run lookup currently returns no runs and the local runtime was not used to execute tests. Do not report PASS until an actual Actions result is visible.
- Next: inspect Actions results, fix any failures, then perform a real browser playthrough of both cases and verify that authored claims are registered only when their dialogue nodes are reached.

- Added dialogue-graph reachability assertions: every authored claim node in the audited dialogue packs must be reachable from the start node or a conditional entry rule through answer links.
- Browser persistence acceptance now checks two distinct rumor chains: a statement tied to rumor A is excluded from A's corroboration choices but remains eligible for rumor B when it is independent of B.

- Fixed a UI/domain mismatch: source-picker origin NPC filtering now considers only active claims. A superseded rumor statement no longer blocks a later firsthand observation from the same NPC.
- Added regression coverage for a superseded rumor claim revised into an independent firsthand statement while a second active witness remains the rumor origin.
- The `b34c8aa` run list is historical and does not validate newer heads. Current runner status is recorded in the latest checkpoint below.
- Latest checked head at this checkpoint: `07f549dd90a66e7107a71ffe41238ea5859387f6`. Seven PR/push workflow runs were registered, but all jobs remained queued with `runner: null`; CI PASS is not confirmed. Investigate GitHub Actions runner availability.

## 2026-11-24 continuation — real dialogue claim integration

- Expanded `tests/dialogue-claim-integration.test.mjs` to load the real authored dialogue files for both investigations (five case-001 dialogues and three case-002 dialogues), find a route to each authored claim node, and traverse that route through the real `DialogueEngine`.
- Each claim is asserted to be recorded exactly once and only after its node is reached, with the expected NPC, dialogue, node, and direct-observation metadata.
- Latest branch head at this checkpoint: `9d9958355e2bf1bd69460f1e0ebca0805ddb93de`. PR #180 remains open; `main` remains untouched.
- Seven Actions checks were registered for the code head, but all remained `queued` and had no assigned runner (`runner: null`). CI is not PASS; investigate runner availability.
- Next: complete desktop/mobile browser acceptance for both cases, including story transitions and endings, after CI becomes executable.

## 2026-11-24 continuation — first real CI failure triage

- The first executed checks exposed seven unit-test failures and one modal keyboard audit failure; Responsive audit passed.
- Fixed stale cross-case dialogue snapshot handling so case mismatch is rejected before NPC dialogue lookup.
- Fixed DialogueEngine node-effect calls to use the normalized current node, preserving stable node IDs in authored testimony claims.
- Updated source inquiry fixtures to require a real origin witness and an independent firsthand corroborating witness; same-source hearsay is explicitly rejected.
- Normalized source inquiry `originSources` in serialization and made board snapshot comparison insensitive to JSON key order.
- Normalized VM-originated call event payloads before deep equality assertions.
- Modal keyboard audit now waits for Bootstrap's actual `hidden.bs.modal` lifecycle event; EventController also captures the opener at `show.bs.modal`, with a new assertion that capture occurred.
- Current code head: `4c8a20e7b82d239dd5c116c36eea0e7eedc23700`. A new push Quality gate is queued. No PASS claimed yet.
- Next: inspect the new Quality gate logs, fix remaining failures, then verify all browser workflows on the same latest SHA.

- Latest branch head after documentation synchronization: `1dc09d6a8460d2221816a527ca6f543d1c05490c`.
- Seven workflows are registered on that head, but every job remains queued with `runner: null`; no rerun result is available yet. Do not claim CI PASS.


## 2026-12-01 — актуальный handoff PR #180

**Проверенная база:** `test/modal-keyboard-focus-audit`  
**Проверенный HEAD:** `488cab761e3fb8f4ed607d76f001a6ad780c919a`  
**PR:** #180 открыт, target `main`; `main` не изменялась.

### CI на одном SHA — PASS
- Modal UX audit: success.
- Responsive audit: success.
- Thomas promise acceptance: success.
- Quality checks: success.
- Visual smoke: success.
- Quality gate: `build-and-tests` success, `browser-persistence` success.

Не переносить этот PASS на будущие коммиты: любое изменение ветки требует повторной проверки обязательных workflow на новом едином SHA.

### Следующий шаг — финальная ручная приёмка 1.0
1. Запустить игру локально из проверенного HEAD и пройти расследование 001 целиком, не используя тестовые фикстуры.
2. Пройти расследование 002 целиком, проверить переходы отношений и обещание Томаса.
3. Проверить все шесть маршрутов концовок, сохранение/загрузку и повторный запуск дела.
4. Повторить критичные UI-переходы на desktop и мобильной ширине.
5. Зафиксировать дефекты только если они воспроизводятся; новые идеи отправлять в Backlog 1.1.

**Не делать:** не сливать PR #180, не менять `main`, не расширять scope новыми механиками до завершения приёмки.


## 2026-12-01 — CI повторно подтверждён на актуальном PR HEAD

- PR #180: открыт; ветка `test/modal-keyboard-focus-audit`; HEAD `23cbb6694edafc8f49eea1f7aed0c8a16a75669f`; base `main`.
- На этом точном SHA завершены успешно все workflow: Modal UX, Responsive, Thomas Promise Acceptance, Quality checks, Visual smoke, Quality gate (оба job).
- Visual Smoke artifact `ghost-signal-visual-smoke` создан, 18.3 MB; содержит desktop/mobile screenshots.
- `tests/alternate-endings.test.mjs` автоматически проверяет authored perfect/partial/failed ending selection для case 001 и case 002, а также социальное последствие нарушенного обещания. Это не доказывает ручное прохождение шести маршрутов.
- Следующий обязательный шаг — ручная игровая приёмка обоих дел и всех шести концовок. Зафиксировать только воспроизводимые дефекты.
- Не менять `main`, не сливать PR и не выпускать 1.0 до закрытия ручной приёмки.


## 2026-12-01 — уточнено фактическое покрытие финальной приёмки

Проверен полный `scripts/visual-smoke.mjs`: он проходит реальные UI-пути обоих расследований и проверяет все шесть авторских исходов:

- Case 001: failed / partial / perfect.
- Case 002: failed / partial / perfect.
- Запуск выполняется на desktop 1440×900 и mobile 390×844.
- Дополнительно проверяются реальные интеракции с уликами, сохранение и reload, восстановление прерванного диалога, повторное прохождение и сброс активного run без потери lifetime history.
- На PR HEAD `d3927e6810199c8ff837de85236a1aee6d4e7027` все семь workflow завершились success.

**Остаётся:** ручная приёмка владельцем проекта в обычном браузере/на целевом устройстве. Автоматические шесть маршрутов уже PASS; не путать автоматический E2E и личное игровое тестирование.


## 2026-12-01 15:03 — актуальная проверка PR #180

- PR #180 открыт, base `main`, mergeable = true.
- Точный HEAD: `fc81dca164b1d6cee8eb351e8b7c220efd3c3a67`.
- Все 7 записей workflow на этом HEAD завершились success (шесть названных workflow, включая два запуска Quality gate).
- Артефакт `ghost-signal-visual-smoke` существует, не истёк, 18,745,637 bytes.
- Автоматический smoke покрывает шесть авторских исходов двух дел, desktop 1440×900 и mobile 390×844, сохранение/reload, восстановление диалога, replay и reset.
- Следующий шаг не требует новых функций или рефакторинга: владелец проекта запускает игру из этого HEAD и проходит оба расследования целиком. Записать только воспроизводимые дефекты.
- До подтверждения ручной приёмки не сливать PR #180, не менять `main`, не объявлять 1.0 выпущенной.


## 2026-12-01 — CI полностью зелёный; пользовательское тестирование отложено на последний этап

- PR #180 открыт, base `main`, mergeable = true.
- Проверенный кодовый HEAD: `10e8824c153d325638f11b0cb192be75a100f6b0`.
- Все 7 workflow на точном HEAD завершились success: Quality checks, Thomas promise, Modal UX, Responsive, Visual smoke, два Quality gate jobs.
- `ghost-signal-visual-smoke` artifact: доступен, не истёк, 18,649,742 bytes.
- `package.json`: version 1.0.0; Node >=20; `npm run build` выполняет syntax, game-data validation и Node tests.
- Продукт — браузерная игра, запускаемая через `npm start`; не описывать её как EXE или desktop installer.
- По решению владельца ручное тестирование переносится в последний этап: сначала закончить техническую стабилизацию, release preparation и документацию, затем отдать один финальный кандидат для прохождения обоих дел.
- Следующий конечный шаг: release-preparation audit (README/status, launch instructions, version/license/release notes, tracked temp files). Не расширять scope, не менять `main`, не сливать PR и не выпускать 1.0 до последнего пользовательского gate.


## 2026-12-01 — Release preparation checkpoint

- PR #180 HEAD `93bbcf6d3c312fcddf6b1b7d14addecf29276ac8`, base `main`, open and mergeable.
- All seven CI workflow runs on this exact SHA passed.
- MIT `LICENSE` added; `docs/RELEASE_CHECKLIST.md` added; README project status corrected; draft release notes added at `docs/RELEASE_NOTES_1.0.0.md`.
- Manual owner playthrough remains intentionally last, per user request.
- Do not merge or tag until owner accepts both investigations. After acceptance: merge PR, verify main CI, publish `v1.0.0`.


## 2026-12-01 — final CI checkpoint before owner acceptance

- PR #180 remains open against `main`; verified green release candidate SHA: `8b96dc243a5ef5615e257ed0999115c3f3ae63f6`.
- All seven registered workflow runs on that exact SHA passed: Quality checks, Modal UX, Thomas Promise, Responsive, Visual Smoke, and two Quality Gate runs.
- `README.md`, `docs/RELEASE_CHECKLIST.md`, and `docs/RELEASE_NOTES_1.0.0.md` now reference the latest green candidate.
- The only remaining pre-release gate is the owner's final playthrough of both cases. This is intentionally postponed until all technical and documentation preparation is complete.
- After owner acceptance: merge PR #180, verify CI on `main`, then publish `v1.0.0`.
- Until then: no merge, no tag, no release, no new 1.0 scope.


## 2026-12-01 — CI завершён на релизном кандидате

- PR #180 HEAD `d44217ccf97cc54d32783ac055aade9f5847795e`, base `main`, открыт и mergeable.
- Все 7 workflow на этом точном SHA завершились success: Quality checks, Thomas Promise, Modal UX, Responsive, Visual Smoke и два Quality Gate jobs.
- Release checklist, README и Release Notes синхронизированы с `d44217cc`.
- Остался последний gate: владелец проходит оба расследования целиком. После подтверждения — merge PR, CI на main, публикация `v1.0.0`.
- До этого не менять main, не сливать PR и не публиковать релиз.


## 2026-12-01 — зелёный CI на актуальном кандидате

- PR #180 HEAD `aa25a82435298cb9acc52a5531c2d465921bfe7d`, base `main`, открыт и mergeable.
- Все 7 workflow на этом SHA завершились success.
- Release checklist, README и Release Notes синхронизированы с этим кандидатом.
- Следующий и последний pre-release gate — прохождение владельцем обоих расследований. После принятия: merge PR, CI на main, публикация `v1.0.0`.
- До этого не менять main, не сливать PR и не публиковать релиз.


## 2026-12-01 — CI подтверждён на актуальном кандидате

- PR #180 HEAD `81a4fe6e2c7c542176325ed316c6d0dc9b384e88`, base `main`, открыт и mergeable.
- Все семь workflow на этом SHA завершились success.
- README, release checklist и release notes ссылаются на `81a4fe6e`.
- Следующий и последний pre-release gate — прохождение владельцем обоих расследований. После принятия: merge PR, CI на main, публикация `v1.0.0`.
- До этого не менять main, не сливать PR и не публиковать релиз.


## 2026-12-01 — техническая приёмка релизного кандидата закрыта

- PR #180 HEAD `049959cc6d7a61175062f312a05017a605b972d7`, base `main`, открыт и mergeable.
- Все семь workflow на этом SHA завершились success.
- README, release checklist и release notes синхронизированы с `049959cc`.
- Техническая подготовка 1.0 завершена. Следующий и последний pre-release gate — прохождение владельцем обоих расследований.
- После принятия: merge PR, CI на main, публикация `v1.0.0`. До этого не менять main, не сливать PR и не публиковать релиз.
