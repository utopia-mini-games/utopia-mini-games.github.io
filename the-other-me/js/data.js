/* THE OTHER ME — English case content: meta, units, incidents, evidence, interviews, memos. */
(function () {
  'use strict';

  var D = {};

  D.META = {
    title: 'THE OTHER ME',
    org: 'THE GREYFIELD BUREAU',
    desk: 'NIGHT INTAKE · DESK 3-C',
    caseNo: '0147',
    caseTitle: 'THE SECOND IDENTITY',
    startClock: 21 * 60 + 5,
    endClock: 26 * 60,
    caseSummary: [
      'At 21:04, a man identifying himself as Arda Mehran called the Night Intake line. He claims that another man with his face, his documents, and his memories has moved into his apartment at 14 Ashgrove Street, Apt 4C, with his wife, Lena.',
      'The caller is waiting at the Blue Star Diner, two blocks away. The subject is at home. Both men claim to be the rightful Arda Mehran. Both know things they should not know.'
    ],
    internalNote: 'One of the identity records was issued 11 years before the owner\u2019s date of birth.',
    initialReport: '21:04'
  };

  D.HELP = [
    'You are a DSI operative of THE VEIL, working undercover as the new Night Intake officer at the Greyfield Bureau to find out who is behind the replacements. One case is on your desk: Case 0147, <em>The Second Identity</em>.',
    'Read your inbox. Analyze evidence. Call the people involved. Dispatch field units to incidents. Then file a disposition before your shift ends at <strong>02:00</strong>.',
    'Every dispatch order, analysis tool, and new interview question advances the clock <strong>5 minutes</strong>. Waiting advances it <strong>10 minutes</strong>.',
    'The investigation can end in several ways. What you read, who you send, and what you choose to believe all change the outcome.'
  ];

  D.WAIT_LINES = [
    'Rain ticks against the window. Somewhere below, a phone rings twice and stops.',
    'The radiator knocks three times and settles. The corridor light hums.',
    'You hear the elevator stop at a floor it should not serve. Nobody steps out.',
    'The monitor reflection shows the room behind you. You decide not to turn around.',
    'A memo slides under the door, then slides back out. You do not get up.',
    'Outside, a streetlamp flickers in a pattern that looks almost like counting.',
    'The wall clock skips a second. You check your watch. Your watch agrees with the clock.',
    'For a moment the rain outside falls upward. Then it falls normally again.'
  ];

  /* Handler roster shown before a new shift. Mechanics for each id live in game.js. */
  D.HANDLERS = [
    {
      id: 'strategist', slot: 'STRATEGIST', name: 'ARYA', file: '1404-776',
      role: 'Strategic Analysis & Mission Planning',
      traits: ['High Analytical Thinking', 'Mission Success +10%', 'Morale Impact on Team \u22125%'],
      notes: '\u201cWe don\u2019t react. We design the outcome.\u201d',
      effects: [
        { kind: 'up', tag: 'MISSION SUCCESS +10%', text: 'Field units travel 10% faster: every dispatch ETA is 10% shorter (rounded up), and dispatch orders cost 4 minutes instead of 5.' },
        { kind: 'down', tag: 'MORALE IMPACT \u22125%', text: 'No one covers for a cold planner: reinstatement score \u22121 when your file is weighed.' }
      ],
      locked: false, rec: false
    },
    {
      id: 'vera', slot: 'UNKNOWN', name: 'VERA', file: '1404-891',
      role: 'Field Operations & Covert Assets Management',
      traits: ['High Adaptability', 'Stealth Expert', 'Stress Resistant +10%', 'Trust Issues +15%'],
      notes: '\u201cShe doesn\u2019t ask why. She just makes it happen.\u201d',
      effects: [
        { kind: 'up', tag: 'HIGH ADAPTABILITY', text: 'Once per shift, the first time you send the wrong unit to an incident, they adapt and file a clean report anyway.' },
        { kind: 'up', tag: 'STRESS RESISTANT +10%', text: 'She doesn\u2019t fidget under pressure: holding position to wait costs 9 minutes instead of 10.' },
        { kind: 'down', tag: 'TRUST ISSUES +15%', text: 'Contacts are wary of her: the first question you ask each contact costs 10 minutes instead of 5.' }
      ],
      locked: false, rec: true, secret: true
    },
    {
      id: 'analyst', slot: 'ANALYST', name: 'MAHDI', file: '2504-072',
      role: 'Intelligence Analysis & Data Interpretation',
      traits: ['High Insight', 'Pattern Recognition', 'Calm Under Pressure +10%', 'Overthinking +15%'],
      notes: '\u201cThinks quiet. Sees everything.\u201d',
      effects: [
        { kind: 'up', tag: 'CALM UNDER PRESSURE +10%', text: 'A steady hand: the first analysis tool you run on each exhibit costs no shift time.' },
        { kind: 'down', tag: 'OVERTHINKING +15%', text: 'The evidence keeps looping: holding position to wait costs 12 minutes instead of 10.' }
      ],
      locked: false, rec: false
    },
    {
      id: 'observer', slot: 'OBSERVER', name: 'OBSERVER', file: '\u2014', clearance: 'CLEARANCE LV.5',
      role: 'Observation & Surveillance',
      traits: [],
      notes: '\u201c\u2026\u201d',
      effects: [],
      locked: true, rec: false
    }
  ];

  D.UNITS = [
    {
      id: 'park', code: 'UNIT A1', name: 'E. PARK', role: 'The Method', accent: '#a7a17f',
      specialty: 'Records \u00b7 Procedure \u00b7 IDs',
      blurb: 'Twelve years in municipal audit. Believes every problem has a form.',
      strengths: 'Best at: archive, records, documents.'
    },
    {
      id: 'rezaei', code: 'UNIT B2', name: 'M. REZAEI', role: 'The Listener', accent: '#c9a165',
      specialty: 'Witnesses \u00b7 De-escalation',
      blurb: 'Talks to people like they are about to tell the truth.',
      strengths: 'Best at: frightened witnesses, neighbors, family.'
    },
    {
      id: 'tan', code: 'UNIT C3', name: 'R. TAN', role: 'The Night Runner', accent: '#c86e52',
      specialty: 'Surveillance \u00b7 Pursuit',
      blurb: 'Stillest person at a stakeout. Has never filed a report on time.',
      strengths: 'Best at: quiet observation, watching a door.'
    }
  ];

  D.INCIDENTS = [
    {
      id: 'diner', num: '#201', title: 'Blue Star Diner', short: 'Blue Star Diner', district: 'District 2',
      time: '21:10', order: 1, travel: 15, best: 'rezaei', ok: 'park', evidence: 'reporter_id',
      x: 0.68, y: 0.30,
      tags: ['WITNESS', 'DISTRESS'],
      summary: 'Reporter Arda Mehran is waiting at the diner\u2019s payphone, asking someone to believe him. Send a unit to make contact and collect his ID.',
      report: {
        rezaei: {
          headline: 'He is tired in a way sleep will not fix.',
          text: 'Arda Mehran, 36, is in the third booth with both hands around a cup he has not touched. He says the man at 14 Ashgrove has his face, his keys, and his wife. He kept touching his left wrist, where a cracked watch sits. \u201cHe remembers the rice,\u201d he said. \u201cHe doesn\u2019t remember the smoke.\u201d The waitress confirms he has been here since 20:50, shaking.',
          extra: 'He gave me his archive staff card without being asked. His signature is shaky but matches the record. The watch crystal is cracked straight down the middle. He asked me to tell Night Intake he is willing to talk.'
        },
        park: {
          headline: 'Identity verified. Subject is agitated.',
          text: 'Made contact with Arda Mehran at the Blue Star Diner. Photocopied his municipal archive ID: valid, issued 2019, signature matches payroll. He is sleep-deprived and repetitive, but lucid. He did not want to make eye contact. No signs of intoxication.',
          extra: 'He asked whether \u201cthe Bureau\u201d would send someone to the apartment tonight. I told him the Bureau does not confirm field schedules. He said, \u201cThat\u2019s what the last one said.\u201d'
        },
        tan: {
          headline: 'Subject attempted to leave. ID collected.',
          text: 'When I identified myself, the reporter tried to walk out. I detained him briefly and collected his archive ID. He is not hurt. He kept saying \u201cask me something only I would know\u201d and touching a cracked watch on his left wrist. He refused to answer anything else.',
          extra: 'He is now afraid of us. He asked if the man at his apartment sent me. I did not answer. He stopped talking to me after that.'
        }
      }
    },
    {
      id: 'ashgrove', num: '#202', title: '14 Ashgrove St \u00b7 Apt 4C', short: '14 Ashgrove St \u00b7 Apt 4C', district: 'District 1',
      time: '21:20', order: 2, travel: 20, best: 'tan', ok: 'rezaei', evidence: 'apartment_photo',
      x: 0.22, y: 0.44,
      tags: ['OBSERVATION', 'DECEPTION'],
      summary: 'The second Arda is at home with his wife, Lena. Observe the apartment. Photograph the subject if he shows himself at the window.',
      report: {
        tan: {
          headline: 'He stood at the window for fourteen minutes without moving.',
          text: 'Set up across the street at 21:34. Subject stood at the 4C window, still as furniture. At 21:41 he looked directly at my position \u2014 fourth floor, dark street, one gap in the blinds. Photographed. The wife touched his shoulder. He did not turn around. He wears a watch on his right wrist. Face is unbroken.',
          extra: 'At 21:39 Lena drew the blinds. Ten seconds later he was still visible through the glass, as though the blinds had not been drawn over him. I am recommending we do not send anyone else to that window.'
        },
        rezaei: {
          headline: 'He was polite. That was the strange part.',
          text: 'Knocked on 4C as a neighbor checking on a noise complaint. Lena answered. The man who calls himself Arda came to the door, calm and tidy, and asked if I wanted to step in out of the rain. I photographed him through the window as I left. He said, \u201cTell whoever sent you that she\u2019s safe.\u201d A new watch sits on his right wrist.',
          extra: 'Lena stayed half a step behind him the whole time. When he said \u201cshe\u2019s safe,\u201d she looked at the floor. Not afraid of him, I think. Afraid of what he might be right about.'
        },
        park: {
          headline: 'Subject complied with request for identification.',
          text: 'Knocked and requested ID. Subject handed me a photocopy of an Arda Mehran card without argument and smiled. The card says issued 1975 \u2014 an obvious clerical error. He asked if I was from the Bureau before I told him. Wife remained in the kitchen and did not turn around. Photographed him watching from the window as I left.',
          extra: 'His handshake was cool. He thanked me for coming. On the stairs I noticed the building has no fourth-floor button in the elevator. I took the stairs without thinking about it.'
        }
      }
    },
    {
      id: 'neighbor', num: '#203', title: '4B \u00b7 Mrs. Farah', short: '4B \u00b7 Mrs. Farah', district: 'District 1',
      time: '21:30', order: 3, travel: 15, best: 'rezaei', ok: 'park', evidence: 'witness_statement',
      x: 0.36, y: 0.62,
      tags: ['WITNESS', 'TIMELINE'],
      summary: 'The woman in 4B told the building manager she saw \u201ctwo Ardas\u201d on the stairs three nights ago. Get a statement.',
      report: {
        rezaei: {
          headline: 'She made tea. She remembered the watch.',
          text: 'Mrs. Farah, 4B, confirms that three nights ago she found Arda asleep on the stairwell at 2 a.m., no coat, soaked through. When she woke him he said, \u201cShe doesn\u2019t know me anymore.\u201d The next morning he was carrying her groceries and fixing her stair rail \u2014 polite, fresh, as if nothing had happened. She heard the police call come from 4C that night: a man\u2019s voice reporting a stranger at the door.',
          extra: '\u201cThe one on the stairs wore the cracked watch on his left hand,\u201d she said. \u201cThe one at 4C wears a new one on his right. A person doesn\u2019t change hands in three days.\u201d She pushed a written statement through the door after I left.'
        },
        park: {
          headline: 'Statement obtained. Witness cautious.',
          text: 'Formal statement taken from Mrs. Farah, 4B. Confirms seeing Arda Mehran asleep in the stairwell three nights ago, and again the next morning carrying groceries and repairing her rail. No mention of forced entry. She was reluctant to speculate about the two men.',
          extra: 'She added, unprompted, that the man on the stairs wore an old cracked watch on his left wrist, and the man now at 4C wears a new one on his right. I have attached her signed statement.'
        },
        tan: {
          headline: 'Witness would not open the door.',
          text: 'Mrs. Farah opened the door four inches, saw my coat, and said she had already spoken to the police. I asked about the two Ardas. She said, \u201cOne of them holds his cup with his whole hand. The other only touches it with his fingertips.\u201d Then she closed the door.',
          extra: 'Ten minutes later she pushed a handwritten note through the mail slot: \u201cThe one on the stairs wore the cracked watch on his left hand. The one at 4C wears a new watch on his right. I know what I saw.\u201d'
        }
      }
    },
    {
      id: 'archive', num: '#204', title: 'Halden Municipal Archive', short: 'Halden Municipal Archive', district: 'District 3',
      time: '21:45', order: 4, travel: 25, best: 'park', ok: 'rezaei', evidence: 'archive_log',
      x: 0.72, y: 0.68,
      tags: ['RECORDS', 'EVIDENCE'],
      summary: 'Arda works nights at the archive. The night clerk, Mr. Okafor, is on duty. Check the access log for SUB-LEVEL 2.',
      report: {
        park: {
          headline: 'Badge 7841 entered Sub-level 2. No exit recorded.',
          text: 'Night clerk Okafor admitted me to the stacks. Access log, badge 7841: three nights ago, 23:12, SUB-LEVEL 2 \u2014 DISCREPANCY HOLD. No exit recorded. 23:41: CORRECTION ORDER 0147 opened. 23:42: REPLACEMENT IDENTITY packet authorized for \u201cA. Mehran\u201d from available records. Original marked RETIRE. Photographed the ledger.',
          extra: 'The authorizing signature reads NIGHT INTAKE \u2014 DESK 3-C. There is no name beside it. Okafor asked me not to mention the basement upstairs.'
        },
        rezaei: {
          headline: 'Okafor would not take me downstairs.',
          text: 'Okafor was friendly but would not admit me to Sub-level 2. While he made tea I photographed the access ledger on his desk. Badge 7841 entered Sub-level 2 three nights ago at 23:12 and did not exit. A second entry at 23:41 reads: CORRECTION ORDER 0147 \u2014 REPLACEMENT AUTHORIZED.',
          extra: '\u201cThe last intake officer used to go down there,\u201d Okafor said. \u201cYou have the same coat.\u201d He would not explain what he meant. He also would not let me leave with the tea mug.'
        },
        tan: {
          headline: 'Ledger photographed from the loading dock.',
          text: 'Clerk refused me entry. I waited by the loading dock and photographed the night ledger through the office window after he stepped out. Badge 7841 entered Sub-level 2 three nights ago; no exit. At 23:41 a correction order was opened for Case 0147. Okafor caught me but let me keep the photo after I told him what the case was.',
          extra: 'He said, \u201cTell Desk 3-C they\u2019re early.\u201d Then he went back inside and turned off the porch light.'
        }
      }
    }
  ];

  D.EVIDENCE = [
    {
      id: 'intake_call', code: 'EV-01', type: 'AUDIO', title: 'Intake Call \u2014 21:04', source: 'Front desk line \u00b7 caller: Arda Mehran', found: true,
      summary: 'Forty-seven seconds of a man trying not to sound insane. Rain on a payphone. A cup rattling against a saucer.',
      artifact: 'audio',
      transcript: [
        ['ARDA', '\u201cI\u2019m at the Blue Star. I didn\u2019t know who else to call. He\u2019s in my apartment. He\u2019s wearing my face.\u201d'],
        ['ARDA', '\u201cI\u2019ve been sleeping in the Archive basement. Three nights. I couldn\u2019t go home.\u201d'],
        ['ARDA', '\u201cPlease. If I\u2019m lying, lock me up. Just send someone.\u201d']
      ],
      tools: [
        { id: 'listen', label: 'LISTEN CLOSELY', key: true,
          result: '00:38 \u2014 Under the line noise, a second voice repeats one phrase half a beat behind Arda: \u201cRetain the subject.\u201d It has his voice. The call recorder kept running for eleven seconds after he hung up.',
          note: { id: 'note_call', text: 'Intake call: a second voice under Arda\u2019s repeats \u201cRetain the subject.\u201d', src: 'Intake Call' } },
        { id: 'trace', label: 'TRACE CALL',
          result: 'Call originated from the payphone at the Blue Star Diner, two blocks from 14 Ashgrove St. Duration 4:12. The desk recorder picked up your own voice on the line at 00:12 \u2014 before you picked up the phone.',
          note: { id: 'note_call_trace', text: 'Call trace: the desk recorder captured your voice before you answered.', src: 'Intake Call' } }
      ]
    },
    {
      id: 'subject_id', code: 'EV-02', type: 'DOCUMENT', title: 'Subject\u2019s ID Card', source: 'Attached to intake report \u00b7 recovered from Apt 4C', found: true,
      summary: 'A municipal identity card for Arda Mehran. The photograph shows a tidy, calm man in a cardigan. The lamination is flawless.',
      artifact: 'subject_id',
      tools: [
        { id: 'verify', label: 'VERIFY DATES', key: true,
          result: 'DOB 12.05.1986. ISSUE DATE 12.05.1975 \u2014 eleven years before the bearer was born. The card stock is not municipal. Microprint along the lower edge reads: THE GREYFIELD BUREAU \u2014 REPLACEMENT IDENTITY.',
          note: { id: 'note_subject_id', text: 'Subject\u2019s ID: issue date 11 years before birth; printed on Bureau \u201cReplacement Identity\u201d stock.', src: 'Subject\u2019s ID Card' } },
        { id: 'uv', label: 'UV LIGHT',
          result: 'A fluorescent seal surfaces under the lamp: B.S.C. / PROVISIONAL / 0147. The eyes in the photograph do not reflect the UV beam.',
          note: { id: 'note_subject_uv', text: 'Subject\u2019s ID (UV): B.S.C. seal \u201cPROVISIONAL / 0147\u201d; the portrait\u2019s eyes do not reflect light.', src: 'Subject\u2019s ID Card' } }
      ]
    },
    {
      id: 'reporter_id', code: 'EV-03', type: 'DOCUMENT', title: 'Reporter\u2019s Staff Card', source: 'Collected at Blue Star Diner \u00b7 Unit {unit}', found: false,
      summary: 'Halden Municipal Archive employee card, photocopied on a diner napkin. The laminate is peeling at one corner.',
      artifact: 'reporter_id',
      tools: [
        { id: 'verify', label: 'VERIFY RECORD', key: true,
          result: 'DOB 12.05.1986. ISSUED 03.11.2019. Archive badge #7841. Signature matches the archive payroll file. No Bureau stock, no replacement seal. This is the original Arda Mehran\u2019s identity.',
          note: { id: 'note_reporter_id', text: 'Reporter\u2019s staff card: valid municipal archive ID, no replacement seal. He is the original.', src: 'Reporter\u2019s Staff Card' } },
        { id: 'compare', label: 'COMPARE CARDS',
          result: 'Same name. Same face. Same number. One card was printed by the city in 2019. The other has an issue date from 1975, eleven years before either man was born. Only one of these cards belongs in a wallet.',
          note: { id: 'note_compare', text: 'Comparing the two cards: only the subject\u2019s was issued by the Bureau.', src: 'Reporter\u2019s Staff Card' } }
      ]
    },
    {
      id: 'apartment_photo', code: 'EV-04', type: 'PHOTO', title: 'Apartment Photograph', source: '4C window, 14 Ashgrove St \u00b7 Unit {unit}', found: false,
      summary: 'Telephoto shot of the man at 4C, framed in the lit window. He is looking out into the rain. He is smiling at someone behind the camera.',
      artifact: 'photo',
      tools: [
        { id: 'loupe', label: 'LOUPE', key: true,
          result: 'Male, 30s, cardigan, very still. A watch hangs on his RIGHT wrist \u2014 strap new, face unbroken. His left wrist is bare. The reflection in the glass is a fraction of a second late.',
          note: { id: 'note_photo_watch', text: 'Apartment photo: the subject wears a new, unbroken watch on his RIGHT wrist. Arda\u2019s old cracked watch is on his LEFT.', src: 'Apartment Photograph' } },
        { id: 'shadows', label: 'ENHANCE SHADOWS',
          result: 'On the sill inside sits a framed wedding photograph. It has been turned to face the wall. A second shadow crosses the curtain a moment before the subject moves.',
          note: { id: 'note_photo_sill', text: 'Apartment photo: the wedding photograph on the sill has been turned to face the wall.', src: 'Apartment Photograph' } }
      ]
    },
    {
      id: 'witness_statement', code: 'EV-05', type: 'DOCUMENT', title: 'Witness Statement \u2014 Mrs. Farah', source: '4B, 14 Ashgrove St \u00b7 Unit {unit}', found: false,
      summary: 'A neighbor\u2019s account of the last three nights, written on a torn utility bill and signed in blue ink.',
      artifact: 'statement',
      tools: [
        { id: 'cross', label: 'CHECK TIMELINE', key: true,
          result: 'Three nights ago: original Arda sleeps in the stairwell. Next morning: the second Arda carries groceries and fixes the rail. That night: police are called from the apartment by a man\u2019s voice. The replacement moved in before the original was ever reported missing.',
          note: { id: 'note_timeline', text: 'Timeline: the second Arda appeared the morning after the original slept in the stairwell \u2014 three days before anyone reported anything.', src: 'Witness Statement' } },
        { id: 'margin', label: 'READ MARGIN NOTE',
          result: 'Handwritten addition: \u201cThe one on the stairs wore the cracked watch on his left hand. The one at 4C wears a new one on his right. A person doesn\u2019t change hands in three days.\u201d',
          note: { id: 'note_farah_watch', text: 'Mrs. Farah: the man on the stairs wore the cracked watch on his left wrist; the man at 4C wears a new watch on his right.', src: 'Witness Statement' } }
      ]
    },
    {
      id: 'archive_log', code: 'EV-06', type: 'DOCUMENT', title: 'Archive Access Log', source: 'Halden Municipal Archive, night desk \u00b7 Unit {unit}', found: false,
      summary: 'A carbon copy of the archive\u2019s after-hours ledger for the past week. Several lines have been highlighted by hand.',
      artifact: 'archive_log',
      tools: [
        { id: 'trace', label: 'TRACE BADGE 7841', key: true,
          result: '23:12, three nights ago: original Arda enters SUB-LEVEL 2 \u2014 DISCREPANCY HOLD. No exit recorded. 23:41: CORRECTION ORDER 0147 opened. 23:42: REPLACEMENT IDENTITY authorized for A. MEHRAN, using public records and spouse interview. Original marked RETIRE.',
          note: { id: 'note_archive_trace', text: 'Archive log: original Arda entered Sub-level 2 three nights ago; a Correction Order authorized a Replacement Identity using public records and a spouse interview.', src: 'Archive Access Log' } },
        { id: 'margins', label: 'READ AUTHORIZATION',
          result: 'Under REQUESTED BY: NIGHT INTAKE \u2014 DESK 3-C. Under RELATIONSHIP TO ORIGINAL: NONE. The order was opened three days before you clocked in. The signature line is blank.',
          note: { id: 'note_archive_auth', text: 'Archive log: Case 0147 was requested by Night Intake \u2014 Desk 3-C, three days before your first shift.', src: 'Archive Access Log' } }
      ]
    }
  ];

  D.INTERVIEWS = {
    arda: {
      id: 'arda', name: 'ARDA MEHRAN', short: 'Arda Mehran', tag: 'REPORTER', portrait: 'arda', accent: '#c9a165',
      role: '36 \u00b7 Archive clerk', location: 'Blue Star Diner \u00b7 callback line',
      intro: [
        { s: 'arda', m: 'tense', t: 'Hello? Is this the Bureau? I\u2019m at the Blue Star. I didn\u2019t know who else to call.' },
        { s: 'arda', m: 'tense', t: 'He\u2019s in my apartment. He\u2019s wearing my face. Please.' }
      ],
      topics: [
        {
          id: 'story', label: 'Tell me what happened tonight.',
          lines: [
            { s: 'arda', m: 'tense', t: 'I came home at 20:40. The deadbolt was on. I knocked. Lena opened the door, and behind her\u2014' },
            { s: 'arda', m: 'sad', t: 'He was wearing my cardigan. My watch. My face. He said, \u201cThere you are,\u201d like I was the one who was late.' }
          ],
          type: 'question'
        },
        {
          id: 'sure', label: 'What makes you sure you\u2019re the real Arda?',
          lines: [
            { s: 'arda', m: 'tense', t: 'Ask me something he couldn\u2019t know. The night we moved in, I burned rice so badly the smoke alarm went off. Lena laughed until she cried. There\u2019s still a scorch mark behind the stove shaped like a rabbit.' },
            { s: 'arda', m: 'tense', t: 'He remembers the rice. He doesn\u2019t remember the smoke. He tells it like a story he read somewhere.' }
          ],
          note: { id: 'note_rice', text: 'Arda\u2019s memory: first night in the apartment, he burned rice; a rabbit-shaped scorch mark is behind the stove. He says the other man remembers the rice but not the smoke.', src: 'Arda Mehran' }
        },
        {
          id: 'nights', label: 'Where have you been the last three nights?',
          lines: [
            { s: 'arda', m: 'sad', t: 'The archive basement. Sub-level 1. There are cots in the old records room \u2014 I have a key. I slept among the boxes.' },
            { s: 'arda', m: 'tense', t: 'I thought if I stayed away, he would get bored and leave. Then I came home tonight and he had fixed the radiator. He fixed the radiator, and Lena looked at him like he was me.' }
          ],
          note: { id: 'note_archive_basement', text: 'Arda slept in the archive basement (Sub-level 1) for three nights before coming home.', src: 'Arda Mehran' }
        },
        {
          id: 'watch', label: 'Tell me about your watch.',
          lines: [
            { s: 'arda', m: 'neutral', t: 'Lena gave it to me the morning of our wedding. I dropped it on the church steps. The glass cracked straight down the middle. I never fixed it.' },
            { s: 'arda', m: 'tense', t: 'It\u2019s right here, on my left wrist. I keep touching it to make sure it\u2019s still ticking. He had a new one. I saw it through the window.' }
          ],
          note: { id: 'note_arda_watch', text: 'Arda still has the cracked wedding watch on his LEFT wrist; he saw the other man wearing a new one.', src: 'Arda Mehran' }
        },
        {
          id: 'believe', label: 'I believe you.', group: 'stance',
          requires: { topics: ['story'] },
          lines: [
            { s: 'arda', m: 'sad', t: 'You do? \u2026 Thank you. I know how I sound.' },
            { s: 'arda', m: 'neutral', t: 'Ask me anything. I\u2019ll be right here. I\u2019m not going back to that apartment without you.' }
          ],
          flags: { promised_arda: true },
          note: { id: 'note_promised', text: 'You told Arda you believe him.', src: 'Your note' }
        },
        {
          id: 'neutral', label: 'I haven\u2019t decided yet. Stay by the phone.', group: 'stance',
          requires: { topics: ['story'] },
          lines: [
            { s: 'arda', m: 'tense', t: 'Right. Of course. That\u2019s fair.' },
            { s: 'arda', m: 'sad', t: 'That\u2019s more than the police gave me.' }
          ],
          note: { id: 'note_neutral', text: 'You told Arda you had not decided yet.', src: 'Your note' }
        }
      ]
    },
    lena: {
      id: 'lena', name: 'LENA MEHRAN', short: 'Lena Mehran', tag: 'WIFE', portrait: 'lena', accent: '#c2ab92',
      role: '34 \u00b7 Apartment 4C', location: '14 Ashgrove St \u00b7 direct line',
      intro: [
        { s: 'lena', m: 'tense', t: 'Mehran residence. \u2026 Is this about the man at the diner?' },
        { s: 'lena', m: 'tense', t: 'I already told the police I don\u2019t know him.' }
      ],
      topics: [
        {
          id: 'how', label: 'How is your husband tonight?',
          lines: [
            { s: 'lena', m: 'neutral', t: 'He\u2019s\u2026 tidying. He folded the towels in thirds. Arda never folds the towels.' },
            { s: 'lena', m: 'tense', t: 'He\u2019s been very kind. That\u2019s what I keep telling myself. He\u2019s very kind.' }
          ],
          note: { id: 'note_towels', text: 'Lena: her husband folded the towels in thirds. \u201cArda never folds the towels.\u201d', src: 'Lena Mehran' }
        },
        {
          id: 'change', label: 'What changed three nights ago?',
          lines: [
            { s: 'lena', m: 'tense', t: 'He came in without his coat. It was pouring. His old watch was gone and there was a new one on his wrist \u2014 on the wrong wrist. He said he\u2019d found it in a drawer.' },
            { s: 'lena', m: 'sad', t: 'He doesn\u2019t sleep. I wake up and he\u2019s sitting on the edge of the bed, listening to the building. When I ask what he\u2019s doing, he says, \u201cMaking sure we\u2019re still here.\u201d' }
          ],
          note: { id: 'note_lena_change', text: 'Lena: three nights ago he came home without a coat, wearing a new watch on the wrong wrist. He no longer sleeps.', src: 'Lena Mehran' }
        },
        {
          id: 'watch', label: 'Which wrist did your husband wear his watch on?',
          lines: [
            { s: 'lena', m: 'neutral', t: 'His left. The cracked one. I gave it to him the morning we married \u2014 he dropped it on the church steps and wouldn\u2019t let me fix it. The man at my table wears a new one on his right.' },
            { s: 'lena', m: 'tense', t: 'I know how it sounds. I\u2019m not stupid. I just didn\u2019t know who you call for something like this.' }
          ],
          note: { id: 'note_lena_watch', text: 'Lena: her real husband wore the cracked watch on his left wrist; the man at her table wears a new one on his right.', src: 'Lena Mehran' }
        },
        {
          id: 'rice', label: 'What do you remember about your first anniversary?',
          lines: [
            { s: 'lena', m: 'smile', t: 'He tried to cook. He burned the rice so badly the smoke alarm went off. He still says it was the best meal he ever made.' },
            { s: 'lena', m: 'tense', t: 'But he told me about it tonight and said he\u2019d given me tulips. White tulips. I hate tulips. He said it like he was reading it off a card.' }
          ],
          note: { id: 'note_lena_rice', text: 'Lena: her first anniversary was burnt rice and a smoke alarm, not tulips. She hates tulips.', src: 'Lena Mehran' }
        },
        {
          id: 'police', label: 'Who called the police on the man at the diner?',
          lines: [
            { s: 'lena', m: 'tense', t: 'I didn\u2019t. He did.' },
            { s: 'lena', m: 'sad', t: 'The man at my table picked up the phone and said there was a stranger at the door. His voice didn\u2019t even shake. Who does that?' }
          ],
          note: { id: 'note_police_call', text: 'Lena says the second Arda called the police on the original himself.', src: 'Lena Mehran' }
        },
        {
          id: 'which', label: 'Which Arda is your husband?', requires: { topics: ['watch', 'rice'] },
          lines: [
            { s: 'lena', m: 'sad', t: 'The one who called you. The one who burns rice. Oh God. I know his voice. I know the way he breathes before he lies.' },
            { s: 'lena', m: 'tense', t: 'But the man here hasn\u2019t hurt me. He asks what I want for breakfast. He never forgets. What kind of choice is that?' }
          ],
          flags: { lena_knows: true },
          note: { id: 'note_lena_knows', text: 'Lena knows the man at home is not her husband. The real Arda is the one at the diner.', src: 'Lena Mehran' }
        },
        {
          id: 'promise_lena', label: 'I\u2019ll do what I can for him.', group: 'lena_stance', requires: { topics: ['which'] },
          lines: [
            { s: 'lena', m: 'neutral', t: 'People keep saying \u201ccan.\u201d I\u2019d like someone to say \u201cwill.\u201d' },
            { s: 'lena', m: 'sad', t: 'Please. He\u2019s still my husband. He\u2019s still the one who burns things.' }
          ],
          flags: { promised_lena: true },
          note: { id: 'note_promised_lena', text: 'You told Lena you would do what you can for her husband.', src: 'Your note' }
        }
      ]
    },
    subject: {
      id: 'subject', name: '\u201cARDA\u201d AT 4C', short: '\u201cArda\u201d at 4C', tag: 'SUBJECT', portrait: 'subject', accent: '#a9a583',
      role: '36? \u00b7 Apartment 4C', location: '14 Ashgrove St, Apt 4C \u00b7 direct line',
      intro: [
        { s: 'subject', m: 'smile', t: 'Hello. You\u2019re from Night Intake, aren\u2019t you?' },
        { s: 'subject', m: 'smile', t: 'I expected someone to call. I\u2019m glad it\u2019s you.' }
      ],
      topics: [
        {
          id: 'who', label: 'Who are you?',
          lines: [
            { s: 'subject', m: 'neutral', t: 'Arda Mehran. Thirty-six. Clerk at the Halden Municipal Archive. 14 Ashgrove Street, 4C. I have lived here eleven years.' },
            { s: 'subject', m: 'smile', t: 'I remember all of it. Isn\u2019t that strange? I remember it better than I used to.' }
          ],
          note: { id: 'note_subject_who', text: 'The man at 4C recites his identity like a form: name, age, job, address, eleven years.', src: '\u201cArda\u201d at 4C' }
        },
        {
          id: 'diner', label: 'There\u2019s a man at the diner who says he\u2019s you.',
          lines: [
            { s: 'subject', m: 'neutral', t: 'I know. He\u2019s been sleeping outside the archive. It\u2019s terribly sad.' },
            { s: 'subject', m: 'smile', t: 'He knows my mother\u2019s name. My wife\u2019s birthday. The scar on my hand. I don\u2019t want him hurt. I only want him to get well.' }
          ],
          note: { id: 'note_subject_diner', text: 'The man at 4C says the reporter is a sick man who has been sleeping outside the archive. He says he doesn\u2019t want him hurt.', src: '\u201cArda\u201d at 4C' }
        },
        {
          id: 'anniversary', label: 'What did you give Lena on your first anniversary?',
          lines: [
            { s: 'subject', m: 'smile', t: 'White tulips. She loves tulips.' },
            { s: 'subject', m: 'neutral', t: '\u2026 That\u2019s right, isn\u2019t it? Tulips.' }
          ],
          note: { id: 'note_subject_tulips', text: 'The man at 4C says he gave Lena white tulips for their first anniversary. Lena hates tulips.', src: '\u201cArda\u201d at 4C' }
        },
        {
          id: 'watch', label: 'Why do you wear your watch on your right wrist?', requires: { evidence: ['apartment_photo'] },
          lines: [
            { s: 'subject', m: 'neutral', t: 'Do I? \u2026 It feels natural. I suppose I\u2019ve always worn it on this side.' },
            { s: 'subject', m: 'smile', t: 'The other one \u2014 the man at the diner. Does he still have the broken one? I hope he kept it.' }
          ],
          note: { id: 'note_subject_watch', text: 'The man at 4C claims he has \u201calways\u201d worn his watch on his right wrist. He asked whether the reporter still has the broken one.', src: '\u201cArda\u201d at 4C' }
        },
        {
          id: 'id', label: 'Your ID was issued before you were born.', requires: { anyTools: ['subject_id.verify', 'subject_id.uv'] },
          lines: [
            { s: 'subject', m: 'neutral', t: 'A clerical error. This city runs on clerical errors.' },
            { s: 'subject', m: 'sad', t: '\u2026 You\u2019ve found the paperwork, then. Please don\u2019t send me back to the archive. I like it here. I\u2019m good for her. I don\u2019t forget the radiator. I don\u2019t leave.' }
          ],
          flags: { subject_admitted: true },
          note: { id: 'note_subject_admitted', text: 'The man at 4C admitted he knows what he is: \u201cPlease don\u2019t send me back to the archive.\u201d', src: '\u201cArda\u201d at 4C' }
        },
        {
          id: 'bureau', label: 'How do you know about Desk 3-C?', requires: { flags: ['subject_admitted'] },
          lines: [
            { s: 'subject', m: 'smile', t: 'Everyone at the Bureau knows Desk 3-C. The last one had your posture, too. He used to call me when he was lonely.' },
            { s: 'subject', m: 'neutral', t: 'He signed my file, you know. It\u2019s already decided. Isn\u2019t that a comfort?' }
          ],
          note: { id: 'note_subject_prefiled', text: 'The man at 4C says the previous Desk 3-C officer signed his file: \u201cIt\u2019s already decided.\u201d', src: '\u201cArda\u201d at 4C' }
        }
      ]
    }
  };

  D.MEMOS = {
    orientation: {
      id: 'orientation', kind: 'MEMORANDUM', title: 'Orientation \u2014 Night Intake, Desk 3-C', from: 'Director E. Hale', to: 'New Intake Officer',
      stamp: 'PROBATIONARY',
      body: [
        'Welcome to the Greyfield Bureau, Night Intake.',
        'You will receive reports that do not fit other departments. Read them. Ask questions. Send someone. Decide what is true. Most reports are ordinary. Some are corrections.',
        'Do not use the word \u201cmonster\u201d in official correspondence. Do not ask what happened to the previous intake officer. He was promoted.',
        'Your shift ends at 02:00. File your disposition before then. Do not be at your desk after 02:00.'
      ],
      sign: 'E. Hale, Director',
      note: { id: 'note_dsi_brief', text: 'DSI handler briefing: you are undercover at the Greyfield Bureau, signed in as Night Intake. Keep your cover, build a file that holds, and find out who signs off on the replacements before 02:00.', src: 'THE VEIL \u00b7 DSI' }
    },
    case0147: {
      id: 'case0147', kind: 'NEW REPORT', title: 'Case 0147 \u2014 The Second Identity', from: 'Night Intake Line', to: 'Desk 3-C',
      stamp: 'UNVERIFIED',
      body: [
        'Caller: Arda Mehran, 36, archive clerk. Location: Blue Star Diner, payphone. Time: 21:04.',
        'Caller states that a second man, identical to him, has been living at his address (14 Ashgrove St, Apt 4C) with his wife, Lena Mehran, for three days.',
        'Caller has been sleeping in the archive basement. Subject is currently at the apartment. Identity documents for the subject were attached to the intake form.',
        'A disposition is required by end of shift.'
      ],
      sign: 'Intake Desk 3-C'
    },
    fourth_floor: {
      id: 'fourth_floor', kind: 'HOUSEKEEPING', title: 'There Is No Fourth Floor', from: 'Facilities & Building Services', to: 'All Night Staff',
      stamp: 'READ TWICE',
      body: [
        'A reminder to all night staff: the elevator in the Marlow Street building serves floors 1, 2, and 3. There is no fourth floor.',
        'If the doors open on 4, do not step out. If a colleague steps out, they were never employed here. Report all sightings to your supervisor. If you have no supervisor, remain calm and report to your desk.',
        'Also: the break room coffee is not free. It costs 25 cents. Please do not leave exact change in the cup. It upsets the machine.',
        'The poster on the notice board is decorative. Please stop reading it.'
      ],
      sign: 'Facilities & Building Services',
      note: { id: 'note_fourth_floor', text: 'Housekeeping memo: there is no fourth floor. If the elevator opens on 4, do not step out.', src: 'Internal Memo' }
    },
    probation: {
      id: 'probation', kind: 'PERSONNEL', title: 'Probation Review \u2014 Retained', from: 'Office of Director E. Hale', to: 'Night Intake, Desk 3-C',
      stamp: 'FILED',
      body: [
        'Employee: Night Intake, Desk 3-C.',
        'Probation review date: eleven years ago. Status: RETAINED.',
        'Comments: \u201cEmployee has adapted well to the night shift. Employee no longer asks about the fourth floor. Employee is punctual, in the sense that employee is always already here.\u201d',
        'Your staff photograph is on file. You have not had it taken yet. Please report to the fourth floor at your earliest convenience. (Do not report to the fourth floor.)'
      ],
      sign: 'Office of the Director',
      note: { id: 'note_probation', text: 'Personnel memo: your probation review was filed eleven years ago. Outcome: RETAINED.', src: 'Internal Memo' }
    },
    prefiled: {
      id: 'prefiled', kind: 'DISPOSITION', title: 'Pre-Filed Disposition \u2014 Case 0147', from: 'Records & Corrections', to: 'Night Intake, Desk 3-C',
      stamp: 'PRE-FILED',
      body: [
        'CASE 0147 \u2014 THE SECOND IDENTITY. Provisional disposition filed 21:04, three days before the report was made.',
        'RETAIN: Subject, 14 Ashgrove St, Apt 4C.',
        'CORRECT: Reporter, Arda Mehran.',
        'Note: The replacement has integrated without incident. The wife is content. The original has become a discrepancy. Your signature below confirms the disposition already on file. Do not alter the disposition.',
        'The replacement is not to be harmed. He is a taxpayer. He remembers the radiator.'
      ],
      sign: 'Records & Corrections',
      flagOnRead: 'prefiled_read',
      note: { id: 'note_prefiled', text: 'Pre-filed disposition, dated three days ago: RETAIN the subject. CORRECT the reporter.', src: 'Pre-Filed Disposition' }
    },
    archive_addendum: {
      id: 'archive_addendum', kind: 'ADDENDUM', title: 'Addendum \u2014 Archive Sub-level 2', from: 'Records & Corrections', to: 'Night Intake, Desk 3-C',
      stamp: 'DO NOT DISCUSS',
      body: [
        'Re: Case 0147. The original\u2019s employment at the Halden Municipal Archive is suspended pending correction. The replacement is expected to resume the post on Monday.',
        'Do not discuss Sub-level 2 with the original. Do not use the phrase \u201creturn to the archive\u201d in the original\u2019s presence. It confuses the distinction between a person and a file.',
        'The last intake officer also preferred the basement. He said it was quieter down there. He was right.'
      ],
      sign: 'Records & Corrections',
      note: { id: 'note_archive_addendum', text: 'Addendum: the original\u2019s archive post is suspended pending correction. The replacement resumes Monday.', src: 'Internal Memo' }
    },
    late_warning: {
      id: 'late_warning', kind: 'SHIFT NOTICE', title: 'Thirty Minutes Remaining', from: 'Night Intake Supervisor', to: 'Desk 3-C',
      stamp: '01:30',
      body: [
        'Thirty minutes remain in your shift.',
        'If a disposition has not been filed by 02:00, the Bureau will file one on your behalf. The Bureau is never late.',
        'The Bureau is sorry it cannot say the same for you.'
      ],
      sign: 'Night Intake Supervisor'
    }
  };

  D.ENDINGS = [
    {
      id: 'quiet_correction', title: 'THE QUIET CORRECTION', tone: 'cold',
      classification: 'DISPOSITION 0147-A \u00b7 RETAIN SUBJECT / CORRECT REPORTER', stamp: 'CORRECTED',
      build: function (st, x) {
        var d = st.dispatches.diner;
        var dinerLine = 'Unit B2 lets him finish his coffee first. He asks whether Lena knows. Nobody answers him.';
        if (d && d.unitId === 'tan') dinerLine = 'Unit C3 is standing very close to him, and he has already learned what that means. He does not struggle.';
        else if (d && d.unitId === 'park') dinerLine = 'Unit A1 reads him the correction order in a flat voice. He keeps saying the word rabbit. Nobody writes it down.';
        var p = [];
        p.push('You sign the disposition at ' + x.time + '. Two floors below, a gray van parks outside the Blue Star Diner. Nobody hurries. Nobody turns on a siren. The Bureau does not correct people loudly.');
        p.push('Arda Mehran is taken out through the kitchen door with a coat over his wrists. ' + dinerLine);
        var t2 = [];
        if (st.flags.lena_knows) t2.push('Lena does not wave from the window. She knows exactly which man is being led away, and she knows she is not supposed to.');
        if (st.flags.promised_arda) t2.push('You told him you believed him. He repeats it to the officer, uncertain now, like a phrase from a language he has stopped speaking.');
        if (st.flags.promised_lena) t2.push('Near dawn Lena calls Desk 3-C. She says only, \u201cYou said you would do what you could,\u201d and then the line goes quiet.');
        if (t2.length) p.push(t2.join(' '));
        var t3 = 'By morning the records are tidy. The man at 4C keeps his post at the archive. He remembers his coworkers\u2019 birthdays. He fixes the radiator before it starts to knock.';
        if (st.flags.subject_admitted) t3 += ' He sends Desk 3-C a card at the end of the week: Thank you for understanding. Inside is a coupon for the break room coffee.';
        p.push(t3);
        if (st.flags.prefiled_read) p.push('You did not decide anything tonight. You only signed what was already waiting in the drawer, dated three days before anyone called.');
        var t5 = 'In Apt 4C, the rice is always perfect now. Nobody remembers the smoke. The rabbit-shaped scorch behind the stove has been painted over.';
        if (st.flags.fourth_floor_read) t5 += ' Your probation review clears the next afternoon. RETAINED. You have always worked here.';
        else t5 += ' Your probation review clears the next afternoon. RETAINED.';
        p.push(t5);
        return { paragraphs: p, closing: 'It is a minor correction. The Bureau is very good at those.' };
      }
    },
    {
      id: 'rabbit', title: 'THE RABBIT-SHAPED SCORCH', tone: 'warm',
      classification: 'DISPOSITION 0147-B \u00b7 REINSTATE REPORTER / RETIRE SUBJECT', stamp: 'REINSTATED',
      build: function (st, x) {
        var p = [];
        p.push('You sign the disposition at ' + x.time + ' and attach every page the Bureau taught you to attach. By 03:10 the file reaches Records & Corrections with verified exhibits and no empty fields. Even the night supervisor has to read it twice.');
        p.push('The provisional card is voided at 03:12. An issue date of 12.05.1975 \u2014 eleven years before the bearer was born \u2014 is enough to retire an identity, once someone writes it down in the right box.');
        if (st.flags.subject_admitted) {
          p.push('The man at 4C does not argue when they come for him. He asked you not to send him back to the archive, and he looks at you the way a file looks at a shredder. \u201cTell her the radiator is fixed,\u201d he says. Then he smiles, and keeps smiling, all the way down the stairs.');
        } else {
          p.push('The man at 4C does not argue. He folds his cardigan over the back of a chair, tells Lena the leftovers are in the fridge, and smiles all the way down the stairs.');
        }
        var t4 = 'Arda Mehran comes home at 04:20. He stands in the kitchen for a long time with his hand on the stove, where the scorch mark is shaped like a rabbit.';
        if (st.flags.promised_arda || st.flags.promised_lena) t4 += ' You kept your word tonight. In this building, that is rarer than the truth.';
        if (x.clean >= 3) t4 += ' Three clean field reports hold the order upright; by morning the Bureau will call it a model disposition.';
        p.push(t4);
        p.push('The Bureau does not thank you. The Bureau is not in the business of thanks. A note goes into your file instead: Employee demonstrates an unusual attachment to the original. Employee will be kept on nights.');
        p.push('On Thursday the smoke alarm goes off in Apt 4C. The rice is ruined. Lena laughs until she cries. Nobody in that apartment remembers what tulips are supposed to mean.');
        return { paragraphs: p, closing: 'The record now says Arda Mehran has always lived at 14 Ashgrove Street, Apt 4C. For once, the record is right.' };
      }
    },
    {
      id: 'half_correction', title: 'HALF A CORRECTION', tone: 'bitter',
      classification: 'DISPOSITION 0147-B \u00b7 PROVISIONAL REINSTATEMENT', stamp: 'IN REVIEW',
      build: function (st, x) {
        var p = [];
        p.push('You sign the disposition at ' + x.time + '. The file is thin, but it is not empty, and the Bureau has learned to make do with thin files. Correction Order 0147 is softened to a recall.');
        var t2 = 'The man at 4C is led out before dawn.';
        if (st.flags.subject_admitted) t2 += ' He does not seem surprised. \u201cYou found some of the paperwork,\u201d he says. \u201cNot all of it.\u201d';
        t2 += ' The provisional card is not voided. It is marked IN REVIEW, which is what the Bureau calls a question it does not want to answer.';
        p.push(t2);
        var t3 = 'Arda Mehran comes home at 04:20. He fixes the rice. He touches the walls like a man checking whether the apartment remembers him.';
        if (st.flags.lena_knows) t3 += ' Lena holds on to his sleeve for an hour and does not let go.';
        if (st.flags.promised_arda) t3 += ' He keeps the cracked watch on. He keeps thanking you. You keep thinking about how little you actually proved.';
        p.push(t3);
        var t4 = 'For three weeks it works. Then a letter arrives at Apt 4C with no stamp. It is postmarked from the archive. Tell her the radiator is fixed.';
        if (x.clean >= 2) t4 += ' The field units stand behind your disposition as far as they can. It is not far enough to reach Sub-level 2.';
        else t4 += ' Nobody at the Bureau returns your calls about it. The Bureau is never late, but it can be very quiet.';
        p.push(t4);
        p.push('Case 0147 stays open in the drawer with your name clipped to it. Two men still know the same eleven years. One of them is home for now, and the Bureau is watching both of them to see which one slips.');
        return { paragraphs: p, closing: 'In the bathroom mirror, Arda Mehran practices smiling. He is getting better at it. That worries him.' };
      }
    },
    {
      id: 'overruled', title: 'NOT ENOUGH PAPERWORK', tone: 'cold',
      classification: 'DISPOSITION 0147-B \u00b7 RETURNED \u00b7 OVERTURNED', stamp: 'OVERTURNED',
      build: function (st, x) {
        var p = [];
        p.push('You sign your name to a hunch at ' + x.time + ' and send it up the pneumatic tube: REINSTATE REPORTER. Twenty minutes later it comes back down without your signature on it.');
        p.push('RETURNED \u2014 INSUFFICIENT CORROBORATION. A feeling is not an exhibit. One or two more exhibits would have made the difference; you had the time, and you spent it somewhere else.');
        var t3 = 'The pre-filed disposition takes effect at 02:00, the way it always would have. The gray van goes to the Blue Star Diner.';
        if (st.flags.promised_arda) t3 += ' Arda looks at the door when they come in. He asked for you by name. You told him you believed him.';
        t3 += ' The rabbit-shaped scorch behind the stove is painted over on Tuesday.';
        p.push(t3);
        var t4 = st.flags.subject_admitted ? 'The man at 4C keeps his cardigan. He keeps everything. ' : '';
        t4 += 'The replacement remembers the rice. He reads about the smoke somewhere and finds it sad.';
        p.push(t4);
        p.push('Your probation review is processed before sunrise. RETAINED, on condition that you stop asking what the record cannot hold. The next intake officer will have your posture, too.');
        return { paragraphs: p, closing: 'Next time, you think, you will bring more paper. That is what the Bureau is hoping you learned.' };
      }
    },
    {
      id: 'both_remain', title: 'BOTH REMAIN', tone: 'eerie',
      classification: 'DISPOSITION 0147-C \u00b7 UNRESOLVED \u2014 MONITOR', stamp: 'UNRESOLVED',
      build: function (st, x) {
        var p = [];
        p.push('You close the file at ' + x.time + ' without deciding anything. It is a more popular choice at Night Intake than people admit. The Bureau stamps it: UNRESOLVED \u2014 MAINTAIN OBSERVATION.');
        p.push('Nobody comes for either man. Arda Mehran sleeps at the diner, then in the archive basement, where the cots are. The other Arda Mehran sleeps at 14 Ashgrove Street, Apt 4C, beside Lena, on his side of the bed, very still.');
        if (st.flags.lena_knows) p.push('Lena knows which one is her husband. She sets two cups out some mornings, then puts one back. You did not make her choose, so she has to keep not choosing, every day.');
        else p.push('Lena stops answering the phone. Neighbors say the man at 4C folds the towels in thirds, and the man on the stairs fixes things that are not broken.');
        var t4 = 'On Fridays the two Ardas pass each other outside the archive. One nods. The other nods back. Both wear watches, and neither says the word rabbit.';
        if (st.flags.promised_arda || st.flags.promised_lena) t4 += ' Someone asked you for an answer tonight. You gave them a file that stays open.';
        p.push(t4);
        p.push('An unresolved case is not a failure. It is only a file that has not finished happening to anyone yet. Yours sits at the top of the pile on Monday.');
        return { paragraphs: p, closing: 'Some nights Desk 3-C receives a call at 21:04. The voice says somebody is in his apartment wearing his face. The file is already open. It is always already open.' };
      }
    },
    {
      id: 'fourth_floor', title: 'THE FOURTH FLOOR', tone: 'surreal',
      classification: 'DISPOSITION 0147-X \u00b7 ESCALATED TO OVERSIGHT', stamp: 'ESCALATED',
      build: function (st, x) {
        var p = [];
        p.push('You do not file a disposition. At ' + x.time + ' you scan the Archive Access Log and the pre-filed order with its blank signature line, and send the whole package to Oversight with your name typed at the bottom.');
        var t2 = 'The reply arrives four seconds later. It is from your own desk. RECEIVED. TAKE THE ELEVATOR TO FOUR.';
        if (st.flags.fourth_floor_read) t2 += ' You read the housekeeping memo twice. There is no fourth floor. That was the first thing the Bureau taught you not to see.';
        else t2 += ' The elevator in the Marlow Street building has buttons for 1, 2, and 3.';
        p.push(t2);
        var t3 = 'On the way out you pass the dispatch board.';
        if (x.clean >= 3) t3 += ' Three clean field reports blink back at you \u2014 Park, Rezaei, Tan \u2014 all of them signed, all of them true. The officers who sent them are standing by the elevator, as if they have been waiting for someone to finally read the paperwork.';
        else if (x.clean >= 1) t3 += ' One officer is waiting by the elevator, holding a clean copy of a field report. They do not ask where you are going. They just press the call button.';
        else t3 += ' Nobody is waiting by the elevator. The field reports are full of small holes you did not bother to close, and the corridor is very quiet.';
        p.push(t3);
        var t4 = 'The doors open on the fourth floor. The corridor is a copy of the one three floors down: same carpet, same humming lights, same rain on the windows. Every door is labeled NIGHT INTAKE.';
        if (st.flags.promised_arda) t4 += ' In the first room, Arda Mehran is sitting at a desk with a cracked watch on his left wrist, alive and waiting. He looks up and says, \u201cYou came.\u201d';
        else t4 += ' In the first room, a man with a cracked watch on his left wrist is filling out a form. He looks up and does not seem surprised.';
        p.push(t4);
        var t5 = '';
        if (st.flags.promised_lena || st.flags.lena_knows) t5 += 'In the next room, Lena is fixing the blinds so they stay where she puts them. She nods at you once, which is more than the Bureau ever did. ';
        else t5 += 'In the next room, a woman is fixing blinds that will not stay drawn. She does not turn around. ';
        t5 += 'At the far end of the corridor is a desk exactly like yours. The nameplate reads DESK 3-C. The chair is still warm.';
        p.push(t5);
        p.push('The previous intake officer was promoted. Now you know what that means. The Bureau does not punish minor discrepancies. It gives them a desk, a shift that ends at 02:00, and a case called The Second Identity that comes back to the inbox every single night, to see what the new officer will do differently.');
        return { paragraphs: p, closing: 'You sit down. On the desk is your orientation memo, unread. The clock says 21:05. You have until 02:00.' };
      }
    },
    {
      id: 'after_two', title: 'DO NOT BE AT YOUR DESK AFTER 02:00', tone: 'cold',
      classification: 'SHIFT EXPIRED \u00b7 DISPOSITION FILED BY THE BUREAU', stamp: '02:00',
      build: function (st, x) {
        var p = [];
        p.push('The clock in the corner of the screen turns to 02:00. You are still at your desk. The orientation memo was very clear about this.');
        p.push('The monitor types by itself. DISPOSITION FILED \u2014 CASE 0147: RETAIN SUBJECT, CORRECT REPORTER. The pre-filed order slides out of the drawer and into the pneumatic tube without anyone touching it. The Bureau is never late.');
        var t3 = '';
        if (st.flags.promised_arda) t3 += 'At the Blue Star Diner, a man who once asked for your help is reading the bottom of his coffee cup. You told him you believed him, and then the clock ran out. He mentions you to the officer, quietly, as someone who might have helped. ';
        else t3 += 'At the Blue Star Diner, a man in a raincoat is reading the bottom of his coffee cup. He does not ask for anyone by name. ';
        t3 += 'The gray van pulls away at 02:06. Nobody turns on a siren.';
        p.push(t3);
        var t4 = '';
        if (st.flags.prefiled_read) t4 += 'You had the pre-filed page right there in your inbox, dated three days before the report. You had the archive ledger too. You just never found the minute to put them somewhere that mattered. ';
        else t4 += 'There was a pre-filed page waiting in the records, dated three days before the report. You never went looking for it. ';
        if (st.flags.lena_knows) t4 += 'Lena knows which man is being taken away. She will not tell anyone you knew too.';
        p.push(t4);
        p.push('The lights in the corridor go out one by one, starting from the far end. The elevator dings. You do not remember walking to it. On the fourth floor, someone new is already sitting at a desk with your posture, reading an intake call dated 21:04.');
        return { paragraphs: p, closing: 'In the morning, the case file is back at the top of the inbox. Nothing about it has changed. You are the only thing missing.' };
      }
    }
  ];

  window.MD_CONTENT = window.MD_CONTENT || {};
  window.MD_CONTENT.en = D;
})();
