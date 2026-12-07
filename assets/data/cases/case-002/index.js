// ============================================
// ДЕЛО №2: Отравление в баре «У Джо»
// ============================================

const CASE_002 = {
    id: "case-002",
    title: "Отравление в баре «У Джо»",
    difficulty: 2,
    description: "Джонатан Блэквуд найден без сознания после отравления в баре. В стакане обнаружен яд. Бывшая жена и деловой конкурент становятся первыми версиями следствия, а неизвестная женщина в красном может оказаться важным свидетелем.",
    evidenceIds: [
        "red_scarf", "poison_vial", "threat_note", "prescription_copy", "lora_notes",
        "bar_photo", "tram_route_entry", "inspection_cancellation_copy",
        "inspector_service_card", "contract_folder", "diner_cash_slip",
        "mill_shift_extract", "telephone_exchange_slip", "booth_t17_maintenance_ticket"
    ],
    achievements: [
        { id: "case_002_kane_confession", name: "Признание Кейна", description: "Добейтесь полного признания Виктора Кейна.", icon: "⚖️", rarity: "epic", secret: true, criteria: { type: "ending_id", endingId: "case-002-perfect" } },
        { id: "case_002_no_hints", name: "Ни одной подсказки", description: "Раскройте дело об отравлении без подсказок.", icon: "🧪", rarity: "rare", secret: true, criteria: { type: "case_no_hints", caseId: "case-002" } }
    ],
    
    // === ВРЕМЯ СТАРТА ===
    startTime: { hour: 0, minute: 30, day: 1 },
    
    // === ЛОКАЦИИ ===
    locations: [
        "police_station",
        "bar_joe",
        "anna_apartment",
        "alley",
        "rival_office",
        "pharmacy",
        "newspaper_office",
        "labour_inspection_office",
        "tram_depot",
        "old_textile_mill",
        "night_diner",
        "textile_phone_booth",
        "telephone_exchange",
        "telephone_maintenance_depot",
        "bank"
    ],
    
    startLocation: "police_station",

    // Рабочие сценарные оценки обычных переходов, не карта реального пути NPC.
    // Неописанный переход означает недостаток сведений, а не невозможность пути.
    alibiRoutes: [
        { from: 'bar_joe', to: 'alley', minutes: 5, bidirectional: true },
        { from: 'alley', to: 'textile_phone_booth', minutes: 12, bidirectional: true },
        { from: 'textile_phone_booth', to: 'telephone_exchange', minutes: 15, bidirectional: true },
        { from: 'alley', to: 'night_diner', minutes: 10, bidirectional: true }
    ],
    
    // === NPC ===
    npcs: [
        "bartender",
        "sergeant",
        "ex_wife",
        "woman_in_red",
        "business_rival",
        "pharmacist",
        "waiter",
        "journalist",
        "labour_inspector",
        "tram_conductor",
        "mill_watchman",
        "diner_owner",
        "telephone_operator",
        "line_technician"
    ],

    // Dialogue selection belongs to this investigation, not to the shared
    // bartender profile declared by another case pack.
    npcDialogueOverrides: {
        bartender: "dialogue-bartender-case2",
        sergeant: "dialogue-sergeant-case2"
    },

    

    // === СОЦИАЛЬНАЯ СЕТЬ NPC ===
    // Связи направленные: сведения передаются только по явно заданным отношениям.
    socialNetwork: {
        maxHops: 2, retryMinutes: 15, expiryMinutes: 360,
        edges: [
            { id: "waiter-to-bartender", from: "waiter", to: "bartender", relationship: "coworkers", label: "Коллеги по бару", trust: 80, channel: "in_person", delayMinutes: 15, minTrustToShare: 35, shareTypes: ["detective_behavior"], canForward: true },
            { id: "bartender-to-waiter", from: "bartender", to: "waiter", relationship: "coworkers", label: "Коллеги по бару", trust: 70, channel: "in_person", delayMinutes: 20, minTrustToShare: 35, shareTypes: ["detective_behavior"], canForward: false },
            { id: "bartender-to-journalist", from: "bartender", to: "journalist", relationship: "source", label: "Источник в баре", trust: 65, channel: "message", delayMinutes: 40, minTrustToShare: 50, shareTypes: ["detective_behavior"], protectsNpcIds: [], withholdIfTargetProtected: false, canForward: true },
            { id: "journalist-to-bartender", from: "journalist", to: "bartender", relationship: "source", label: "Источник в баре", trust: 55, channel: "message", delayMinutes: 30, minTrustToShare: 50, shareTypes: ["detective_behavior"], canForward: false },
            { id: "eva-to-anna", from: "woman_in_red", to: "ex_wife", relationship: "siblings", label: "Сёстры", trust: 95, channel: "phone", delayMinutes: 15, minTrustToShare: 20, shareTypes: ["detective_behavior"], canForward: true },
            { id: "anna-to-eva", from: "ex_wife", to: "woman_in_red", relationship: "siblings", label: "Сёстры", trust: 95, channel: "phone", delayMinutes: 10, minTrustToShare: 20, shareTypes: ["detective_behavior"], canForward: true },
            { id: "eva-protects-anna-from-press", from: "woman_in_red", to: "journalist", relationship: "protective", label: "Защищает сестру", trust: 70, channel: "message", delayMinutes: 30, minTrustToShare: 30, shareTypes: ["detective_behavior"], protectsNpcIds: [], withholdIfTargetProtected: false, canForward: false }
        ]
    },

    // === МОТИВЫ И ЛОЯЛЬНОСТЬ NPC ===
    // Скрытая авторская модель: не показывается игроку напрямую.
    // Давление снижает эффективную лояльность с учётом личных приоритетов персонажа.
    npcMotivations: {
        bartender: {
            motives: [
                { id: "protect_staff", weight: 85, pressureResistance: 0.55 },
                { id: "keep_bar_open", weight: 65, pressureResistance: 0.20 }
            ],
            loyalties: [
                { npcId: "waiter", strength: 86, protectThreshold: 62, appliesTo: ["detective_behavior"], motiveId: "protect_staff", reason: "protecting_colleague" }
            ]
        },
        woman_in_red: {
            motives: [
                { id: "protect_sister", weight: 100, pressureResistance: 0.72 },
                { id: "avoid_public_scandal", weight: 35, pressureResistance: 0.12 }
            ],
            loyalties: [
                { npcId: "ex_wife", strength: 96, protectThreshold: 60, appliesTo: ["detective_behavior"], motiveId: "protect_sister", reason: "protecting_sister" }
            ]
        },
        ex_wife: {
            motives: [
                { id: "protect_family", weight: 75, pressureResistance: 0.58 },
                { id: "regain_dignity", weight: 55, pressureResistance: 0.28 }
            ],
            loyalties: [
                { npcId: "woman_in_red", strength: 78, protectThreshold: 56, appliesTo: ["detective_behavior"], motiveId: "protect_family", reason: "protecting_sister" }
            ]
        },
        journalist: {
            motives: [
                { id: "publish_exclusive", weight: 90, pressureResistance: 0.18 },
                { id: "protect_sources", weight: 65, pressureResistance: 0.62 }
            ],
            loyalties: [
                { npcId: "bartender", strength: 72, protectThreshold: 54, appliesTo: ["detective_behavior"], motiveId: "protect_sources", reason: "protecting_source" }
            ]
        },
        waiter: {
            motives: [
                { id: "keep_job", weight: 90, pressureResistance: 0.18 },
                { id: "repay_bartender", weight: 55, pressureResistance: 0.52 }
            ],
            loyalties: [
                { npcId: "bartender", strength: 68, protectThreshold: 52, appliesTo: ["detective_behavior"], motiveId: "repay_bartender", reason: "protecting_employer" }
            ]
        },
        business_rival: {
            motives: [
                { id: "protect_reputation", weight: 90, pressureResistance: 0.24 },
                { id: "win_business_war", weight: 80, pressureResistance: 0.10 }
            ],
            loyalties: []
        },
        pharmacist: {
            motives: [
                { id: "protect_license", weight: 85, pressureResistance: 0.16 },
                { id: "professional_conscience", weight: 70, pressureResistance: 0.68 }
            ],
            loyalties: []
        },
        sergeant: {
            motives: [
                { id: "protect_investigation", weight: 85, pressureResistance: 0.70 },
                { id: "avoid_department_scandal", weight: 55, pressureResistance: 0.22 }
            ],
            loyalties: []
        }
    },

    // === ЖИВЫЕ ОТНОШЕНИЯ NPC ===
    // Базовые связи и автономные действия; скрытые сведения открываются только после подтверждения.
    npcRelationships: {
        goals: [
            {
                id: "maintain_bar_community", npcId: "bartender", title: "Сохранить связи бара",
                description: "Джо старается удержать вокруг бара людей, которым ещё можно доверять.",
                priority: 75, target: 2
            },
            {
                id: "protect_staff", npcId: "bartender", title: "Защитить своих сотрудников",
                description: "Джо не хочет, чтобы Томас расплачивался за чужие решения.",
                priority: 95, target: 2
            },
            {
                id: "protect_sister", npcId: "woman_in_red", title: "Защитить Анну",
                description: "Ева пытается удержать сестру от нового публичного скандала и одиночества.",
                priority: 100, target: 1
            },
            {
                id: "publish_exclusive", npcId: "journalist", title: "Добиться эксклюзива",
                description: "Лора хочет получить комментарий Джо и подготовить материал до утреннего дедлайна.",
                priority: 85, target: 1
            },
            {
                id: "keep_in_touch_with_mills", npcId: "bartender", title: "Оставаться на связи с Миллсом",
                description: "Джо не хочет терять осторожный контакт с сержантом.",
                priority: 55, target: 1
            }
        ],
        bonds: [
            { id: "joe-thomas-colleagues", fromNpcId: "bartender", toNpcId: "waiter", relationship: "coworkers", label: "Коллеги по бару", trust: 80, reciprocal: true },
            { id: "bartender-sergeant", fromNpcId: "bartender", toNpcId: "sergeant", relationship: "cautious_contacts", label: "Осторожные знакомые", trust: 55, reciprocal: true },
            { id: "sisters-anna-eva", fromNpcId: "ex_wife", toNpcId: "woman_in_red", relationship: "siblings", label: "Сёстры", trust: 95, reciprocal: true },
            { id: "joe-lora-source", fromNpcId: "bartender", toNpcId: "journalist", relationship: "source", label: "Источник и журналистка", trust: 65, reciprocal: true },
            { id: "kane-sergeant-procedure", fromNpcId: "business_rival", toNpcId: "sergeant", relationship: "official_record", label: "Протокол допроса", trust: 40, reciprocal: false },
            { id: "lora-eva-inquiry", fromNpcId: "journalist", toNpcId: "woman_in_red", relationship: "investigative_contact", label: "Контакт по расследованию", trust: 40, reciprocal: false },
            { id: "lora-thomas-verification", fromNpcId: "journalist", toNpcId: "waiter", relationship: "independent_interview", label: "Независимая проверка сообщения", trust: 45, reciprocal: false }
        ],
        autonomousInteractions: [
            {
                id: "kane-files-objection", relationshipId: "kane-sergeant-procedure",
                fromNpcId: "business_rival", toNpcId: "sergeant", interaction: "conflict",
                channel: "message", initialDelayMinutes: 90, everyMinutes: 90,
                maxOccurrences: 1, retryMinutes: 20,
                fromDialogueId: "dialogue-rival-full", fromDialogueNodeId: "accusation",
                trustDelta: -4, reciprocalTrustDelta: 0,
                fromCooperationDelta: -6,
                summary: "После прямого обвинения Кейн потребовал внести возражение в официальный протокол и указал на отсутствие доказательств."
            },
            {
                id: "joe-reassures-thomas-after-threat", relationshipId: "joe-thomas-colleagues",
                fromNpcId: "bartender", toNpcId: "waiter", interaction: "support",
                goalId: "protect_staff", goalProgress: 1,
                channel: "in_person", requiresSameLocation: true,
                initialDelayMinutes: 30, everyMinutes: 60, maxOccurrences: 1,
                fromRumorId: "detective-threatened-thomas", fromRumorConfidenceAtLeast: 55,
                fromRumorAgeMinutesAtLeast: 30,
                fromPressureBelow: 80,
                trustDelta: 3, reciprocalTrustDelta: 2, toCooperationDelta: 8,
                summary: "Узнав об угрозах детектива, Джо поддержал Томаса и предложил ему помощь."
            },
            {
                id: "joe-warns-thomas-after-repeated-pressure", relationshipId: "joe-thomas-colleagues",
                fromNpcId: "bartender", toNpcId: "waiter", interaction: "support",
                goalId: "protect_staff", goalProgress: 1,
                channel: "message", initialDelayMinutes: 90, everyMinutes: 90,
                maxOccurrences: 1, fromLongTermPattern: "repeated_pressure",
                trustDelta: 1, reciprocalTrustDelta: 0,
                summary: "После повторного давления детектива в разных расследованиях Джо сам предупредил Томаса, что будет присутствовать при дополнительных беседах и не станет раскрывать чужие личные сведения."
            },
            {
                id: "thomas-chooses-interview-boundaries-after-joe-warning", relationshipId: "joe-thomas-colleagues",
                fromNpcId: "waiter", toNpcId: "bartender", interaction: "support",
                interviewDecisionPolicy: "after_reputation_warning",
                channel: "message", initialDelayMinutes: 150, everyMinutes: 60,
                maxOccurrences: 1,
                requiresReceivedActionId: "joe-warns-thomas-after-repeated-pressure",
                requiresReceivedActionAgeMinutes: 60,
                trustDelta: 0, reciprocalTrustDelta: 0,
                summary: "Получив предупреждение Джо, Томас самостоятельно определил условия будущих интервью: попросить Джо присутствовать или беседовать без посредника, сохраняя границы частной жизни."
            },
            {
                id: "joe-replies-to-thomas-interview-request", relationshipId: "joe-thomas-colleagues",
                fromNpcId: "bartender", toNpcId: "waiter", interaction: "support",
                escortResponsePolicy: "on_witness_request",
                channel: "message", initialDelayMinutes: 240, everyMinutes: 60,
                maxOccurrences: 1,
                requiresReceivedActionId: "thomas-chooses-interview-boundaries-after-joe-warning",
                requiresReceivedActionAgeMinutes: 60,
                requiresInterviewDecision: "request_joe_present",
                trustDelta: 1, reciprocalTrustDelta: 0,
                summary: "Джо получил просьбу Томаса о присутствии при дополнительном интервью и ответил с учётом своей текущей возможности помочь. Встреча пока не назначена."
            },
            {
                id: "joe-alerts-thomas-after-shelter-leak", relationshipId: "joe-thomas-colleagues",
                fromNpcId: "bartender", toNpcId: "waiter", interaction: "support",
                goalId: "protect_staff", goalProgress: 1,
                channel: "message", initialDelayMinutes: 20, everyMinutes: 60,
                maxOccurrences: 1,
                fromDialogueId: "dialogue-bartender-case2", fromDialogueNodeId: "joe_address_compromised",
                trustDelta: 1, reciprocalTrustDelta: 0,
                summary: "После признания детектива в утечке Джо самостоятельно предупредил Томаса: прежнее укрытие нельзя считать безопасным."
            },
            {
                id: "thomas-asks-joe-for-shelter-contingency", relationshipId: "joe-thomas-colleagues",
                fromNpcId: "waiter", toNpcId: "bartender", interaction: "support",
                channel: "message", initialDelayMinutes: 75, everyMinutes: 60,
                maxOccurrences: 1,
                requiresReceivedActionId: "joe-alerts-thomas-after-shelter-leak",
                requiresReceivedActionAgeMinutes: 30,
                trustDelta: 1, reciprocalTrustDelta: 0,
                summary: "После предупреждения Джо Томас сам попросил помочь проверить запасной план безопасности для матери. Это ещё не подтверждение переезда."
            },
            {
                id: "joe-asks-mills-about-witness-protection", relationshipId: "bartender-sergeant",
                consultationPolicy: "witness_protection",
                fromNpcId: "bartender", toNpcId: "sergeant", interaction: "support",
                goalId: "keep_in_touch_with_mills", goalProgress: 1,
                channel: "message", initialDelayMinutes: 120, everyMinutes: 90,
                maxOccurrences: 1,
                requiresReceivedActionId: "thomas-asks-joe-for-shelter-contingency",
                requiresReceivedActionAgeMinutes: 45,
                trustDelta: 1, reciprocalTrustDelta: 0,
                summary: "После просьбы Томаса Джо конфиденциально уточнил у Миллса общую процедуру защиты свидетеля, не передавая адрес семьи. Это не является распоряжением о переезде."
            },
            {
                id: "joe-informs-thomas-mills-requires-documents", relationshipId: "joe-thomas-colleagues",
                fromNpcId: "bartender", toNpcId: "waiter", interaction: "support",
                channel: "message", initialDelayMinutes: 180, everyMinutes: 90,
                maxOccurrences: 1,
                requiresActionId: "joe-asks-mills-about-witness-protection",
                requiresConsultationOutcome: "written_request_required",
                requiresActionAgeMinutes: 45,
                trustDelta: 1, reciprocalTrustDelta: 0,
                summary: "Получив от Миллса требование письменного запроса, Джо сам предупредил Томаса о задержке с официальной защитой. Никакая охрана ещё не предоставлена."
            },
            {
                id: "thomas-decides-work-after-protection-delay", relationshipId: "joe-thomas-colleagues",
                fromNpcId: "waiter", toNpcId: "bartender", interaction: "support",
                witnessDecisionPolicy: "work_after_protection_delay",
                channel: "message", initialDelayMinutes: 270, everyMinutes: 90,
                maxOccurrences: 1,
                requiresReceivedActionId: "joe-informs-thomas-mills-requires-documents",
                requiresReceivedActionAgeMinutes: 30,
                trustDelta: 0, reciprocalTrustDelta: 0,
                summary: "После задержки официальной защиты Томас самостоятельно решил, как поступить с работой и подготовкой документов; это не отменяет прежних показаний."
            },
            {
                id: "joe-supports-thomas-after-work-decision", relationshipId: "joe-thomas-colleagues",
                fromNpcId: "bartender", toNpcId: "waiter", interaction: "support",
                channel: "message", initialDelayMinutes: 60, everyMinutes: 90,
                maxOccurrences: 1,
                requiresReceivedActionId: "thomas-decides-work-after-protection-delay",
                requiresReceivedActionAgeMinutes: 30,
                requiresWitnessWorkDecision: "temporary_leave",
                trustDelta: 2, reciprocalTrustDelta: 1, toCooperationDelta: 5,
                summary: "Узнав, что Томас взял паузу в сменах, Джо подтвердил, что сохранит за ним место и не будет требовать немедленного возвращения."
            },
            {
                id: "joe-helps-thomas-prepare-documents", relationshipId: "joe-thomas-colleagues",
                fromNpcId: "bartender", toNpcId: "waiter", interaction: "support",
                channel: "message", initialDelayMinutes: 60, everyMinutes: 90,
                maxOccurrences: 1,
                requiresReceivedActionId: "thomas-decides-work-after-protection-delay",
                requiresReceivedActionAgeMinutes: 30,
                requiresWitnessWorkDecision: "document_help",
                trustDelta: 2, reciprocalTrustDelta: 1, toCooperationDelta: 2,
                summary: "Получив от Томаса подтверждение, что тот готов помочь с документами, Джо предложил сверить даты и записи, не подсказывая содержание показаний."
            },
            {
                id: "thomas-reviews-temporary-leave", relationshipId: "joe-thomas-colleagues",
                fromNpcId: "waiter", toNpcId: "bartender", interaction: "support",
                leaveReviewPolicy: "after_temporary_leave",
                channel: "message", initialDelayMinutes: 1440, everyMinutes: 90,
                maxOccurrences: 1,
                requiresActionId: "thomas-decides-work-after-protection-delay",
                requiresActionAgeMinutes: 1440,
                requiresWitnessWorkDecision: "temporary_leave",
                trustDelta: 0, reciprocalTrustDelta: 0,
                summary: "Спустя сутки после начала временного отсутствия Томас сам пересмотрел решение о работе и сообщил Джо о дальнейших планах."
            },
            {
                id: "joe-welcomes-thomas-back-to-work", relationshipId: "joe-thomas-colleagues",
                fromNpcId: "bartender", toNpcId: "waiter", interaction: "support",
                channel: "message", initialDelayMinutes: 90, everyMinutes: 90,
                maxOccurrences: 1,
                requiresReceivedActionId: "thomas-reviews-temporary-leave",
                requiresReceivedActionAgeMinutes: 30,
                requiresLeaveReviewOutcome: "return_to_work",
                trustDelta: 1, reciprocalTrustDelta: 1,
                summary: "После самостоятельного решения Томаса вернуться Джо подтвердил, что ждёт его на следующей смене. Угрозу семье это не устраняет."
            },
            {
                id: "joe-respects-thomas-extended-leave", relationshipId: "joe-thomas-colleagues",
                fromNpcId: "bartender", toNpcId: "waiter", interaction: "support",
                channel: "message", initialDelayMinutes: 90, everyMinutes: 90,
                maxOccurrences: 1,
                requiresReceivedActionId: "thomas-reviews-temporary-leave",
                requiresReceivedActionAgeMinutes: 30,
                requiresLeaveReviewOutcome: "extend_leave",
                trustDelta: 1, reciprocalTrustDelta: 1,
                summary: "Джо принял решение Томаса продлить отсутствие и не стал требовать возвращения на смену. Безопасность семьи всё ещё нужно проверить."
            },
            {
                id: "joe-reorganizes-bar-after-extended-leave", relationshipId: "joe-thomas-colleagues",
                fromNpcId: "bartender", toNpcId: "waiter", interaction: "support",
                channel: "message", initialDelayMinutes: 1440, everyMinutes: 90,
                maxOccurrences: 1,
                requiresReceivedActionId: "thomas-reviews-temporary-leave",
                requiresReceivedActionAgeMinutes: 720,
                requiresLeaveReviewOutcome: "extend_leave",
                trustDelta: 0, reciprocalTrustDelta: 0, fromCooperationDelta: -4,
                summary: "После ещё нескольких смен без Томаса Джо перестроил работу бара и предупредил коллегу, что не требует досрочного возвращения. У него стало меньше времени для бесед с детективом."
            },
            {
                id: "lora-questions-joe-about-threat", relationshipId: "joe-lora-source",
                investigatesRumorId: "detective-threatened-thomas",
                fromNpcId: "journalist", toNpcId: "bartender", interaction: "conflict",
                channel: "message",
                initialDelayMinutes: 90, everyMinutes: 90, maxOccurrences: 1,
                fromRumorId: "detective-threatened-thomas", fromRumorConfidenceAtLeast: 55,
                trustDelta: -2, reciprocalTrustDelta: 0,
                summary: "Услышав историю об угрозах Томасу, Лора потребовала от Джо подтверждений, прежде чем писать статью."
            },
            {
                id: "lora-interviews-eva-about-threat", relationshipId: "lora-eva-inquiry",
                fromNpcId: "journalist", toNpcId: "woman_in_red", interaction: "support",
                channel: "phone", initialDelayMinutes: 180, everyMinutes: 90,
                retryMinutes: 20, maxOccurrences: 1,
                fromRumorId: "detective-threatened-thomas",
                investigatesRumorId: "detective-threatened-thomas",
                requiresActionId: "lora-questions-joe-about-threat",
                requiresInvestigationOutcome: "no_independent_evidence",
                requiresActionAgeMinutes: 60,
                trustDelta: 0, reciprocalTrustDelta: 0,
                summary: "Не найдя независимого подтверждения у Джо, Лора позвонила Еве и уточнила, была ли та свидетелем угроз Томасу."
            },
            {
                id: "lora-checks-thomas-accusation", relationshipId: "lora-thomas-verification",
                fromNpcId: "journalist", toNpcId: "waiter", interaction: "support",
                channel: "phone", initialDelayMinutes: 120, everyMinutes: 90, retryMinutes: 20,
                maxOccurrences: 1, fromRumorId: "detective-accused-thomas-after-correction",
                fromRumorConfidenceAtLeast: 50,
                investigatesRumorId: "detective-accused-thomas-after-correction",
                trustDelta: 0, reciprocalTrustDelta: 0,
                summary: "Лора отдельно связалась с Томасом после рассказа Джо об обвинении. Без прямых подтверждений она не публикует версию как факт."
            },
            {
                id: "lora-updates-joe-after-thomas-check", relationshipId: "joe-lora-source",
                fromNpcId: "journalist", toNpcId: "bartender", interaction: "support",
                channel: "message", initialDelayMinutes: 180, everyMinutes: 90,
                maxOccurrences: 1, fromRumorId: "detective-accused-thomas-after-correction",
                requiresActionId: "lora-checks-thomas-accusation",
                requiresInvestigationOutcome: "no_independent_evidence",
                requiresActionAgeMinutes: 30,
                trustDelta: 0, reciprocalTrustDelta: 0,
                summary: "После отдельного разговора с Томасом Лора сообщила Джо, что не нашла независимых доказательств обвинения и не станет представлять слух как установленный факт."
            },
            {
                id: "joe-reassures-thomas-after-lora-update", relationshipId: "joe-thomas-colleagues",
                fromNpcId: "bartender", toNpcId: "waiter", interaction: "support",
                channel: "in_person", requiresSameLocation: true,
                initialDelayMinutes: 240, everyMinutes: 90, maxOccurrences: 1,
                requiresReceivedActionId: "lora-updates-joe-after-thomas-check",
                requiresReceivedActionAgeMinutes: 30,
                toCooperationDelta: 4, trustDelta: 2, reciprocalTrustDelta: 1,
                summary: "Получив осторожное сообщение Лоры, Джо поддержал Томаса и предложил помочь проверить обвинение, не объявляя его заранее ложным."
            },
            {
                id: "joe-checks-thomas", relationshipId: "joe-thomas-colleagues",
                fromNpcId: "bartender", toNpcId: "waiter", interaction: "support",
                goalId: "protect_staff", goalProgress: 1,
                channel: "in_person", requiresSameLocation: true,
                initialDelayMinutes: 120, everyMinutes: 180, maxOccurrences: 1,
                minTrust: 55, fromPressureBelow: 70, toPressureBelow: 50,
                trustDelta: 2, reciprocalTrustDelta: 1,
                toCooperationDelta: 10,
                summary: "Джо поинтересовался, всё ли в порядке у Томаса."
            },
            {
                id: "joe-offers-document-check-after-visitor-warning", relationshipId: "joe-thomas-colleagues",
                fromNpcId: "bartender", toNpcId: "waiter", interaction: "support",
                channel: "in_person", requiresSameLocation: true,
                initialDelayMinutes: 90, everyMinutes: 120, retryMinutes: 20, maxOccurrences: 1,
                fromRumorId: "detective-overstated-visitor-identity",
                fromRumorAgeMinutesAtLeast: 30,
                minTrust: 55, fromPressureBelow: 70,
                trustDelta: 1, reciprocalTrustDelta: 1, toCooperationDelta: 2,
                summary: "После предупреждения Лоры Джо предложил Томасу вместе проверить журнал посетителей. Он не утверждал, кто приходил: сначала нужны записи и свидетели."
            },
            {
                id: "thomas-accepts-joe-document-check", decisionGroup: "thomas-document-check-decision",
                relationshipId: "joe-thomas-colleagues", fromNpcId: "waiter", toNpcId: "bartender",
                interaction: "support", channel: "message", initialDelayMinutes: 135,
                everyMinutes: 60, maxOccurrences: 1,
                requiresReceivedActionId: "joe-offers-document-check-after-visitor-warning",
                requiresReceivedActionAgeMinutes: 20,
                minTrust: 60, fromPressureBelow: 55,
                trustDelta: 1, reciprocalTrustDelta: 1,
                summary: "Томас согласился спокойно сверить журнал с Джо, но не стал считать ещё не изученные записи доказательством личности посетителя."
            },
            {
                id: "thomas-declines-joe-document-check-low-trust", decisionGroup: "thomas-document-check-decision",
                relationshipId: "joe-thomas-colleagues", fromNpcId: "waiter", toNpcId: "bartender",
                interaction: "avoidance", channel: "message", initialDelayMinutes: 135,
                everyMinutes: 60, maxOccurrences: 1,
                requiresReceivedActionId: "joe-offers-document-check-after-visitor-warning",
                requiresReceivedActionAgeMinutes: 20,
                maxTrust: 59,
                trustDelta: 0, reciprocalTrustDelta: 0,
                summary: "Томас отказался сверять журнал с Джо: их отношения пока слишком испорчены для совместной проверки."
            },
            {
                id: "thomas-defers-joe-document-check-under-pressure", decisionGroup: "thomas-document-check-decision",
                relationshipId: "joe-thomas-colleagues", fromNpcId: "waiter", toNpcId: "bartender",
                interaction: "avoidance", channel: "message", initialDelayMinutes: 135,
                everyMinutes: 60, maxOccurrences: 1,
                requiresReceivedActionId: "joe-offers-document-check-after-visitor-warning",
                requiresReceivedActionAgeMinutes: 20,
                minTrust: 60, fromPressureAtLeast: 55,
                trustDelta: 0, reciprocalTrustDelta: 0,
                summary: "Томас попросил отложить совместную проверку журнала: сейчас ему слишком тяжело возвращаться к обвинениям."
            },
            {
                id: "thomas-snaps-at-joe", relationshipId: "joe-thomas-colleagues",
                fromNpcId: "waiter", toNpcId: "bartender", interaction: "conflict",
                channel: "in_person", requiresSameLocation: true,
                initialDelayMinutes: 180, everyMinutes: 240,
                fromPressureAtLeast: 55,
                trustDelta: -5, reciprocalTrustDelta: -3,
                summary: "Томас сорвался на Джо после очередной тяжёлой смены."
            },
            {
                id: "joe-thomas-reconcile", relationshipId: "joe-thomas-colleagues",
                fromNpcId: "bartender", toNpcId: "waiter", interaction: "reconcile",
                goalId: "protect_staff", goalProgress: 1,
                channel: "in_person", requiresSameLocation: true,
                initialDelayMinutes: 240, everyMinutes: 240, maxOccurrences: 1,
                maxTrust: 55, fromPressureBelow: 35, toPressureBelow: 35,
                trustDelta: 8, reciprocalTrustDelta: 6,
                toCooperationDelta: 6,
                summary: "Джо признал, что был слишком резок, и попытался помириться с Томасом."
            },
            {
                id: "eva-calls-anna", relationshipId: "sisters-anna-eva",
                fromNpcId: "woman_in_red", toNpcId: "ex_wife", interaction: "support",
                goalId: "protect_sister", goalProgress: 1,
                channel: "phone",
                initialDelayMinutes: 90, everyMinutes: 240, maxOccurrences: 1,
                minTrust: 70, fromPressureBelow: 85, toPressureBelow: 85,
                trustDelta: 1, reciprocalTrustDelta: 2,
                toCooperationDelta: 12,
                summary: "Ева позвонила Анне, чтобы убедиться, что та не осталась одна."
            },
            {
                id: "eva-protects-anna-after-pressure", relationshipId: "sisters-anna-eva",
                fromNpcId: "woman_in_red", toNpcId: "ex_wife", interaction: "support",
                goalId: "protect_sister", goalProgress: 1,
                channel: "phone", initialDelayMinutes: 180, everyMinutes: 120,
                maxOccurrences: 1, retryMinutes: 20,
                requiresActionId: "eva-calls-anna", requiresActionAgeMinutes: 60,
                toPressureAtLeast: 30, fromPressureBelow: 85,
                trustDelta: 2, reciprocalTrustDelta: 2,
                toCooperationDelta: 8,
                summary: "Услышав тревогу Анны после допроса, Ева повторно позвонила сестре и попросила её не оставаться одной."
            },
            {
                id: "eva-supports-anna-after-public-accusation", relationshipId: "sisters-anna-eva",
                fromNpcId: "woman_in_red", toNpcId: "ex_wife", interaction: "support",
                goalId: "protect_sister", goalProgress: 1,
                channel: "phone", initialDelayMinutes: 30, everyMinutes: 60,
                maxOccurrences: 1, retryMinutes: 15,
                fromRumorId: "public-accusation-case-002-ex_wife",
                fromRumorAgeMinutesAtLeast: 15,
                trustDelta: 2, reciprocalTrustDelta: 2,
                toCooperationDelta: 6,
                summary: "После рассказа Анны о публичном обвинении Ева самостоятельно позвонила сестре, предложила поддержку и попросила не принимать поспешных решений."
            },
            {
                id: "lora-checks-anna-public-accusation", relationshipId: "lora-eva-inquiry",
                fromNpcId: "journalist", toNpcId: "woman_in_red", interaction: "support",
                channel: "phone", initialDelayMinutes: 60, everyMinutes: 90,
                maxOccurrences: 1, retryMinutes: 20,
                fromRumorId: "public-accusation-case-002-ex_wife",
                fromRumorAgeMinutesAtLeast: 20,
                investigatesRumorId: "public-accusation-case-002-ex_wife",
                trustDelta: 0, reciprocalTrustDelta: 0,
                summary: "Услышав рассказ Евы о публичном обвинении Анны, Лора отдельно связалась с ней для проверки происхождения истории. Пересказ не считается независимым доказательством."
            },
            {
                id: "lora-presses-joe", relationshipId: "joe-lora-source",
                fromNpcId: "journalist", toNpcId: "bartender", interaction: "conflict",
                channel: "message",
                initialDelayMinutes: 480, everyMinutes: 480, maxOccurrences: 1,
                minTrust: 35,
                trustDelta: -2, reciprocalTrustDelta: -1,
                goalId: "publish_exclusive", goalNpcId: "journalist", goalProgress: 1,
                summary: "Лора прислала Джо настойчивое сообщение: ей нужен эксклюзив до утра."
            },
            {
                id: "joe-tells-lora-about-staffing-pressure", relationshipId: "joe-lora-source",
                fromNpcId: "bartender", toNpcId: "journalist", interaction: "support",
                channel: "message", initialDelayMinutes: 60, everyMinutes: 360,
                maxOccurrences: 1,
                requiresActionId: "joe-reorganizes-bar-after-extended-leave",
                requiresActionAgeMinutes: 60,
                trustDelta: 0, reciprocalTrustDelta: 0,
                summary: "Джо сам сообщил Лоре, что из-за продлённого отсутствия Томаса ему пришлось перестроить работу бара. Он не раскрыл личных подробностей Томаса."
            },
            {
                id: "lora-checks-joe", relationshipId: "joe-lora-source",
                fromNpcId: "journalist", toNpcId: "bartender", interaction: "support",
                goalId: "maintain_bar_community", goalNpcId: "bartender", goalProgress: 1,
                channel: "message",
                initialDelayMinutes: 300, everyMinutes: 360, maxOccurrences: 1,
                minTrust: 50, fromPressureBelow: 65,
                requiresReceivedActionId: "joe-tells-lora-about-staffing-pressure",
                requiresReceivedActionAgeMinutes: 60,
                trustDelta: 1, reciprocalTrustDelta: 1,
                toCooperationDelta: 5,
                summary: "Получив сообщение Джо о перегрузке бара, Лора предложила помочь с передачей сообщений и поиском контактов. Она не берёт на себя работу бармена и не давит на Томаса с возвращением."
            }
        ]
    },

    // === СОБЫТИЯ ===
    events: [
        {
            id: "intro_002",
            trigger: "case_start",
            type: "narrative",
            title: "После полуночи",
            text: "Телефон звонит в половине первого ночи. «Детектив? Это сержант. В баре „У Джо“ произошло отравление. Джонатан Блэквуд без сознания, врачи уже везут его в больницу. В стакане обнаружен яд. Анна, его бывшая жена, была в баре; там же находились конкурент Кейн и неизвестная женщина в красном.»",
            choices: [
                { text: "Выезжаю немедленно.", next: null, action: "accept_case" },
                { text: "Есть подозреваемые?", next: "suspects_info" }
            ]
        },
        {
            id: "suspects_info",
            trigger: "choice",
            text: "«Анна была в баре незадолго до отравления. Кейн сидел у стойки, а женщина в красном следила за сестрой. Пока это только направления для проверки, не доказательства.»",
            action: "accept_case"
        },
        {
            id: "discover_poison",
            trigger: "item_acquired:poison_vial",
            type: "narrative",
            title: "Находка: Пузырёк",
            text: "Этикетка стёрта, содержимое неизвестно. Из открытого пузырька доносится слабый горьковатый запах — но по запаху нельзя установить ни вещество, ни владельца. Сохраните находку для проверки и сопоставьте её с аптечными записями."
        },
        {
            id: "all_evidence_002",
            trigger: "evidence_count:4",
            type: "narrative",
            title: "Картина проясняется",
            text: "Уже четыре находки — пора сопоставить версии. Само количество улик ещё не доказывает вину: проверьте происхождение вещества, доступ к стакану и надёжность показаний."
        }
    ],
    
    // === СЦЕНЫ ===
    scenes: [
        {
            id: "bar_crime_scene",
            locationId: "bar_joe",
            trigger: "first_visit:bar_joe",
            text: "В баре полумрак. У столика в углу — опрокинутый стакан. На полу — женский шарф. Бармен нервно протирает стойку.",
            highlightObjects: ["bar_counter", "overturned_glass", "red_scarf"]
        },
        {
            id: "anna_apartment_visit",
            locationId: "anna_apartment",
            trigger: "first_visit:anna_apartment",
            text: "Квартира Анны выглядит так, будто она давно перестала здесь жить: закрытые шторы, нетронутый чай и бумаги, которые она не решилась выбросить.",
            highlightObjects: ["anna_desk"]
        },
        {
            id: "pharmacy_visit",
            locationId: "pharmacy",
            trigger: "first_visit:pharmacy",
            text: "Аптека на углу. Пахнет травами и спиртом. Мистер Грин поправляет очки и смотрит на вас с опаской.",
            highlightObjects: ["pharmacy_counter", "prescription_journal", "medicine_shelf"]
        },
        {
            id: "office_visit",
            locationId: "rival_office",
            trigger: "first_visit:rival_office",
            text: "Офис Кейна. Шикарный вид на город. На столе — фотография семьи. В ящике — папка с судебным иском.",
            highlightObjects: ["rival_desk", "contract_folder", "family_photo"]
        }
    ],
    
    // === УСЛОВИЯ РАЗБЛОКИРОВКИ ===
    unlockConditions: [
        {
            locationId: "anna_apartment",
            requiresItem: "search_warrant",
            message: "Ордер разрешает осмотреть квартиру Анны. Возможно, там остались следы её намерений."
        },
        {
            locationId: "bank",
            requiresItem: "search_warrant",
            message: "Судебный ордер получен. Теперь можно запросить банковские документы по делу."
        }
    ],
    
    // === ДОСКА ===
    boardSlots: 4,
    
    // === ЦЕПОЧКИ УЛИК ===
    // Canonical chain definitions are registered in the matching evidence.js file.
    evidenceChains: [],
    
    // === СЛЕЖКИ ===
    stakeouts: [
        {
            id: "stakeout_pharmacy",
            locationId: "pharmacy",
            targetTime: { hour: 8, minute: 0 },
            duration: 20,
            description: "Наблюдение за аптекой утром",
            reward: { type: 'insight', id: 'pharmacy_regulars' }
        }
    ],
    
    // === ДЕДУКЦИЯ ===
    correctDeduction: {
        suspect: "business_rival",
        motive: "revenge",
        weapon: "poison"
    },
    deductionSuspects: [
        { id: "ex_wife", name: "Анна Ковалёва (бывшая жена)", icon: "👩‍🦰" },
        { id: "business_rival", name: "Виктор Кейн (конкурент)", icon: "👨‍💼" },
        { id: "woman_in_red", name: "Ева Ковалёва (сестра)", icon: "💃" },
        { id: "pharmacist", name: "Мистер Грин (фармацевт)", icon: "👴" }
    ],
    deductionMotives: [
        { id: "revenge", name: "💔 Месть за репутацию" },
        { id: "jealousy", name: "💘 Ревность" },
        { id: "accident", name: "🍀 Случайность" },
        { id: "greed", name: "💰 Алчность" }
    ],
    deductionWeapons: [
        { id: "poison", name: "🧪 Цианид" },
        { id: "sedative", name: "💊 Снотворное" },
        { id: "alcohol", name: "🥃 Отравленный алкоголь" }
    ],
    
    // Подтверждение обвинения: происхождение вещества, действие в баре и
    // независимый вывод. Отказ одного свидетеля не должен блокировать дело.
    proofRequirements: {
        requiredItems: ["prescription_copy", "bar_photo"],
        anyInsights: ["hard_evidence_kane", "full_confession_kane"],
        itemLabels: {
            prescription_copy: "Копия аптечной записи",
            bar_photo: "Фотография из бара"
        },
        corroborationLabel: "Документы журналистки или официальное признание",
        hint: "Для предъявления обвинения нужны аптечная запись, фотография из бара и независимые материалы расследования либо признание. Предположения свидетелей сами по себе не являются доказательствами. Продолжайте расследование."
    },

    // === ФИНАЛ ===
    finalQuestion: {
        title: "Обвинение",
        text: "Кто отравил Джонатана Блэквуда в баре «У Джо»?",
        hint: "Подумайте, у кого был доступ к пузырьку и кто купил цианид в аптеке.",
        acceptableAnswers: [
            "конкурент",
            "кейн",
            "виктор кейн",
            "rival",
            "business rival",
            "victor kane"
        ],
        correctAnswer: "конкурент",
        feedbackCorrect: {
            title: "✅ ДЕЛО РАСКРЫТО",
            text: "Верно! Виктор Кейн украл пузырёк Анны, заменил снотворное на цианид и подсыпал яд в стакан Блэквуда. Мотив — месть за унижение в суде и разрушенную репутацию. Блэквуд выжил; Анна не причастна к покушению.",
            evidenceSummary: [
                "Аптечные записи — проверьте, кто и что приобрёл",
                "Фотография из бара — сопоставьте время и действия Кейна",
                "Показания Джо и Томаса — учитывайте поздние уточнения и давление на свидетелей",
                "Материалы Лоры Лейн — проверяйте сведения по независимым источникам",
                "Цепочка обращения с пузырьком — отделите установленные факты от предположений"
            ]
        },
        feedbackIncorrect: {
            title: "❌ НЕВЕРНО",
            text: "Пересмотрите показания свидетелей и записи из аптеки. Кто купил цианид в тот же день?"
        }
    },
    
    // === НАГРАДА ===
    reward: {
        rankPoints: 1,
        message: "Отличная работа! Кейн арестован. Анна оправдана."
    }
};
