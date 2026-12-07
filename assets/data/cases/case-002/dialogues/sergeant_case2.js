const DIALOGUE_SERGEANT_CASE2 = {
    id: 'dialogue-sergeant-case2',
    npcId: 'sergeant',
    type: 'face_to_face',
    tree: {
        start: 'greeting',
        nodes: {
            greeting: {
                speaker: 'npc',
                text: 'Детектив. Докладывайте по отравлению в баре. Что уже удалось установить?',
                mood: 'professional',
                answers: [
                    { text: 'Пока сверяю показания и проверяю улики из бара.', nextNode: 'briefing' },
                    { text: 'Мне нужен судебный ордер по делу.', nextNode: 'warrant_request', condition: 'evidence_count:3' }
                ]
            },
            briefing: {
                speaker: 'npc',
                text: 'Отличайте то, что свидетели видели сами, от того, что они предполагают. И не закрывайте дело, пока не проверите всё, от чего зависит безопасность свидетелей.',
                mood: 'professional',
                answers: [{ text: 'Принято.', nextNode: 'end_briefing' }]
            },
            warrant_request: DIALOGUE_SERGEANT.tree.nodes.warrant_request,
            review_evidence: DIALOGUE_SERGEANT.tree.nodes.review_evidence,
            end_briefing: DIALOGUE_SERGEANT.tree.nodes.end_briefing
        }
    }
};

registerData('dialogue', DIALOGUE_SERGEANT_CASE2);
