var questions = []
var i = 0
var count = 0
var score = 0
var Ansgiven = []
var previousQuestionIndex = null
var topicName = ''
const submitSound = document.getElementById('submit-sound')

// ── Update this key per activity ──────────────────────────────────────────────
const uniqueKey = 'SE6_Blocks Reasoning I'

// ─── localStorage helpers ─────────────────────────────────────────────────────
function saveToLocalStorage(key, value) {
  let storageData = JSON.parse(localStorage.getItem(uniqueKey)) || {}
  storageData[key] = value
  localStorage.setItem(uniqueKey, JSON.stringify(storageData))
}

function getFromLocalStorage(key) {
  let storageData = JSON.parse(localStorage.getItem(uniqueKey)) || {}
  return storageData[key]
}

// ─── Fetch questions ──────────────────────────────────────────────────────────
fetch('questions.json')
  .then(response => response.json())
  .then(data => {
    const urlParams = new URLSearchParams(window.location.search)
    topicName = urlParams.get('topic')

    const selectedTopic = data.topics.find(t => t.heading === topicName)

    if (selectedTopic) {
      questions = selectedTopic.questions
      count = questions.length

      const savedAnswers = getFromLocalStorage('Ansgiven')
      if (savedAnswers && Array.isArray(savedAnswers) && savedAnswers.length === count) {
        Ansgiven = savedAnswers
      } else {
        Ansgiven = new Array(count).fill(null)
      }

      saveToLocalStorage(topicName + '_totalQuestions', count)
      document.getElementById('heading').innerText = topicName || 'PS'

      const savedIndex = getFromLocalStorage('currentQuestionIndex')
      if (savedIndex !== undefined && savedIndex !== null && savedIndex < count) {
        i = savedIndex
      }

      loadButtons()
      loadQuestion(i)

      const topics = JSON.parse(localStorage.getItem('topics')) || []
      if (!topics.find(t => t.heading === topicName)) {
        topics.push(selectedTopic)
        saveToLocalStorage('topics', topics)
      }
    } else {
      document.getElementById('heading').innerText = 'Topic not found'
      document.getElementById('buttonContainer').innerHTML = 'No questions available for this topic.'
    }
  })

// ─── Sidebar buttons ──────────────────────────────────────────────────────────
function loadButtons() {
  var buttonContainer = document.getElementById('buttonContainer')
  buttonContainer.innerHTML = ''
  for (var j = 0; j < questions.length; j++) {
    var btn = document.createElement('button')
    btn.className = 'btnButton btn smallbtn'
    btn.innerHTML = 'Q' + (j + 1)
    btn.setAttribute('onclick', 'abc(' + (j + 1) + ')')
    if (getFromLocalStorage(topicName + '_completed')) {
      btn.classList.add('disabled-btn')
      btn.disabled = true
    }
    buttonContainer.appendChild(btn)
  }
  updateButtonStyles()
}

// ─── Fraction renderer (for question text) ────────────────────────────────────
function renderQuestionText(questionParts, questionElement) {
  questionElement.innerHTML = ''
  questionParts.forEach(part => {
    if (typeof part === 'string') {
      const tempDiv = document.createElement('div')
      tempDiv.innerHTML = part
      if (part.includes('<') && part.includes('>')) {
        while (tempDiv.firstChild) questionElement.appendChild(tempDiv.firstChild)
      } else {
        questionElement.appendChild(document.createTextNode(part))
      }
    } else if (part.fraction) {
      const { whole, numerator, denominator } = part.fraction
      const span = document.createElement('span')
      span.className = 'mixed-fraction'
      if (whole !== undefined && whole !== '') {
        span.innerHTML = `<span class="whole">${whole}</span><span class="fraction"><span class="numerator">${numerator}</span><span class="denominator">${denominator}</span></span>`
      } else {
        span.innerHTML = `<span class="whole">&nbsp;</span><span class="fraction"><span class="numerator">${numerator}</span><span class="denominator">${denominator}</span></span>`
      }
      questionElement.appendChild(span)
    }
  })
}

// ═══════════════════════════════════════════════════════════════════════════════
//  LAYOUT SWITCH
//  Called at the top of loadQuestion every time.
//  • hasStory = true  → Layout A: story LEFT, question+options RIGHT
//  • hasStory = false → Layout B: question LEFT, options RIGHT
// ═══════════════════════════════════════════════════════════════════════════════
function applyLayout(hasStory) {
  const leftPanel  = document.getElementById('leftPanel')
  const rightPanel = document.getElementById('rightPanel')

  // Always ensure #question and #picdiv exist in the DOM somewhere
  let questionEl = document.getElementById('question')
  let picDiv     = document.getElementById('picdiv')

  // Create them if they don't exist yet (first run)
  if (!questionEl) {
    questionEl = document.createElement('div')
    questionEl.id = 'question'
  }
  if (!picDiv) {
    picDiv = document.createElement('div')
    picDiv.id = 'picdiv'
  }

  if (hasStory) {
    // ── Layout A ──────────────────────────────────────────
    // Left panel shows the story (#picdiv)
    // Right panel top shows question text (#question) then options

    // Move #picdiv → leftPanel
    if (picDiv.parentElement !== leftPanel) {
      leftPanel.innerHTML = ''
      leftPanel.appendChild(picDiv)
    }

    // Move #question → top of rightPanel (before #questiondiv)
    const questiondiv = document.getElementById('questiondiv')
    if (questionEl.parentElement !== rightPanel) {
      rightPanel.insertBefore(questionEl, questiondiv)
    }

    // Style tweaks for Layout A
    leftPanel.style.display  = 'block'
    questionEl.style.textAlign  = 'center'
    questionEl.style.fontSize   = '2rem'
    questionEl.style.fontWeight = '600'
    questionEl.style.marginBottom = '20px'

  } else {
    // ── Layout B ──────────────────────────────────────────
    // Left panel shows question text (#question)
    // #picdiv hidden (no story/image)

    // Move #question → leftPanel
    if (questionEl.parentElement !== leftPanel) {
      leftPanel.innerHTML = ''
      leftPanel.appendChild(questionEl)
    }

    // Make sure #picdiv is in leftPanel but hidden (or remove it)
    if (picDiv.parentElement !== leftPanel) {
      leftPanel.appendChild(picDiv)
    }
    picDiv.style.display = 'none'

    // Style tweaks for Layout B
    leftPanel.style.display  = 'block'
    questionEl.style.textAlign  = 'left'
    questionEl.style.fontSize   = '2.3rem'
    questionEl.style.fontWeight = '400'
    questionEl.style.marginBottom = '0'
  }
}

// ─── Load question ────────────────────────────────────────────────────────────
function loadQuestion(index) {
  var randomQuestion = questions[index]
  if (!randomQuestion) { console.error('No question at index:', index); return }

  // ── 1. Determine layout and apply it ──────────────────────────────────────
  var hasStory = Boolean(randomQuestion.story) || Boolean(randomQuestion.image)
  applyLayout(hasStory)

  var questionEl = document.getElementById('question')
  var picDiv     = document.getElementById('picdiv')
  var optionsElement = document.getElementById('options')

  // ── 2. Clear previous content ─────────────────────────────────────────────
  questionEl.innerHTML = ''
  optionsElement.innerHTML = ''
  picDiv.innerHTML = ''

  // ── 3. Populate LEFT panel ────────────────────────────────────────────────
  if (hasStory) {
    // Layout A — show story or image in picDiv
    picDiv.style.display = 'flex'
    if (randomQuestion.story) {
      picDiv.innerHTML = '<div class="story-text">' + randomQuestion.story + '</div>'
    } else if (randomQuestion.image) {
      var img = document.createElement('img')
      img.src = randomQuestion.image
      img.alt = 'Question Image'
      img.style.maxWidth = '100%'
      img.style.maxHeight = '290px'
      img.style.objectFit = 'contain'
      img.style.borderRadius = '8px'
      picDiv.appendChild(img)
    }
  } else {
    // Layout B — left panel already has #question; picDiv stays hidden
    picDiv.style.display = 'none'
  }

  // ── 4. Populate question text ─────────────────────────────────────────────
  if (randomQuestion.input && Array.isArray(randomQuestion.input)) {
    // Input-type: question text handled inside loadInputQuestion
    questionEl.innerHTML = ''
  } else {
    if (Array.isArray(randomQuestion.question)) {
      renderQuestionText(randomQuestion.question, questionEl)
    } else {
      questionEl.innerHTML = randomQuestion.question
    }
  }

  // ── 5. Optional question sound ────────────────────────────────────────────
  if (randomQuestion.questionSound) {
    var soundBtn = document.createElement('button')
    soundBtn.className = 'btn btn-sound'
    soundBtn.innerText = '🔊 Play Sound'
    soundBtn.onclick = function() { new Audio(randomQuestion.questionSound).play() }
    questionEl.appendChild(document.createElement('br'))
    questionEl.appendChild(soundBtn)
  }

  // ── 6. Populate options / inputs (always in right panel) ──────────────────
  if (randomQuestion.input && Array.isArray(randomQuestion.input)) {
    loadInputQuestion(randomQuestion, optionsElement, index)
  } else if (randomQuestion.options) {
    loadOptionQuestion(randomQuestion, optionsElement, index)
  }

  // ── 7. UI state ───────────────────────────────────────────────────────────
  updateButtonVisibility()
  updateButtonStyles()
  updateButtonText()
}

// ─── Input-type question ──────────────────────────────────────────────────────
function loadInputQuestion(randomQuestion, optionsElement, index) {
  optionsElement.innerHTML = ''
  optionsElement.style.display = 'flex'
  optionsElement.style.flexDirection = 'column'
  optionsElement.style.alignItems = 'center'
  optionsElement.classList.add('input-question')

  var questionContainer = document.createElement('div')
  questionContainer.className = 'question-container'
  questionContainer.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:5px;font-size:1.5em;text-align:center;'

  let inputIndex = 0

  if (Array.isArray(randomQuestion.question)) {
    randomQuestion.question.forEach(part => {
      if (typeof part === 'string') {
        let stringParts = part.split('______')
        stringParts.forEach((stringPart, idx) => {
          if (stringPart) {
            if (stringPart.includes('<br>')) {
              let brParts = stringPart.split('<br>')
              brParts.forEach((brPart, brIdx) => {
                if (brPart.trim()) {
                  let span = document.createElement('span')
                  span.innerHTML = brPart
                  questionContainer.appendChild(span)
                }
                if (brIdx < brParts.length - 1) {
                  questionContainer.appendChild(document.createElement('br'))
                  let lb = document.createElement('div')
                  lb.style.cssText = 'flex-basis:100%;height:0;'
                  questionContainer.appendChild(lb)
                }
              })
            } else {
              let span = document.createElement('span')
              span.innerHTML = stringPart
              questionContainer.appendChild(span)
            }
          }
          if (idx < stringParts.length - 1 && inputIndex < randomQuestion.input.length) {
            addInputField(questionContainer, randomQuestion.input[inputIndex])
            inputIndex++
          }
        })
      } else if (part.fraction) {
        const { whole, numerator, denominator } = part.fraction
        const span = document.createElement('span')
        span.className = 'mixed-fraction'
        let wholeContent = (whole !== undefined && whole !== '') ? `<span class="whole">${whole}</span>` : '<span class="whole">&nbsp;</span>'

        if (whole === '______') {
          let wi = createInputElement(randomQuestion.input[inputIndex])
          span.appendChild(document.createTextNode(' '))
          span.appendChild(wi)
          inputIndex++
        }
        if (numerator === '______') {
          let ni = createInputElement(randomQuestion.input[inputIndex])
          ni.style.width = ni.style.maxWidth = '80px'
          span.innerHTML = wholeContent + `<span class="fraction"><span class="numerator"></span><span class="denominator">${denominator}</span></span>`
          span.querySelector('.numerator').appendChild(ni)
          inputIndex++
        }
        if (denominator === '______') {
          let di = createInputElement(randomQuestion.input[inputIndex])
          di.style.width = di.style.maxWidth = '80px'
          if (numerator !== '______') {
            span.innerHTML = wholeContent + `<span class="fraction"><span class="numerator">${numerator}</span><span class="denominator"></span></span>`
            span.querySelector('.denominator').appendChild(di)
          }
          inputIndex++
        }
        if (numerator !== '______' && denominator !== '______') {
          span.innerHTML = wholeContent + `<span class="fraction"><span class="numerator">${numerator}</span><span class="denominator">${denominator}</span></span>`
        }
        questionContainer.appendChild(span)
      }
    })
  } else {
    let brParts = randomQuestion.question.split('<br>')
    brParts.forEach((brPart, brIdx) => {
      if (brPart.trim()) {
        let stringParts = brPart.split('______')
        stringParts.forEach((part, idx) => {
          if (part) {
            let span = document.createElement('span')
            span.innerHTML = part
            questionContainer.appendChild(span)
          }
          if (idx < stringParts.length - 1 && inputIndex < randomQuestion.input.length) {
            addInputField(questionContainer, randomQuestion.input[inputIndex])
            inputIndex++
          }
        })
      }
      if (brIdx < brParts.length - 1) {
        questionContainer.appendChild(document.createElement('br'))
        let lb = document.createElement('div')
        lb.style.cssText = 'flex-basis:100%;height:0;'
        questionContainer.appendChild(lb)
      }
    })
  }

  optionsElement.appendChild(questionContainer)

  var previouslyEntered = Ansgiven[index]
  if (previouslyEntered && Array.isArray(previouslyEntered)) {
    let inputs = questionContainer.querySelectorAll('.answer-input')
    inputs.forEach((input, idx) => {
      if (previouslyEntered[idx] !== undefined) input.value = previouslyEntered[idx]
    })
  }
}

function addInputField(container, inputField) {
  container.appendChild(createInputElement(inputField))
}

function createInputElement(inputField) {
  let el = document.createElement('input')
  el.type = 'text'
  el.className = 'answer-input'
  el.style.cssText = 'padding:8px;font-size:1em;border:2px solid #ccc;border-radius:6px;text-align:center;width:80px;max-width:80px;'
  el.addEventListener('input', handleInputAnswerChange)
  return el
}

// ─── Option-type question ─────────────────────────────────────────────────────
function loadOptionQuestion(randomQuestion, optionsElement, index) {
  var hasImageOptions   = randomQuestion.options.some(o => o.image)
  var hasTextOnlyOptions = randomQuestion.options.every(o => !o.image)

  if (hasImageOptions) {
    optionsElement.style.display = 'grid'
    optionsElement.style.gridTemplateColumns = 'repeat(2, 1fr)'
    optionsElement.style.gap = '1rem'
    optionsElement.style.justifyContent = 'center'
    optionsElement.classList.remove('text-only')
  } else if (hasTextOnlyOptions) {
    optionsElement.classList.add('text-only')
    optionsElement.classList.remove('input-question')
  }

  var selectedLi = null

  randomQuestion.options.forEach(function(option, idx) {
    var li = document.createElement('li')
    li.classList.add('option-container')
    li.onclick = function() {
      if (selectedLi) selectedLi.style.border = ''
      selectedLi = li
    }

    var radioButton = document.createElement('input')
    radioButton.type = 'radio'
    radioButton.name = 'answer'
    radioButton.value = idx
    radioButton.style.display = 'none'

    if (option.image) {
      var optionWithImage = document.getElementById('options')
      optionWithImage.style.gap = '1rem'
      var optionImage = document.createElement('img')
      optionImage.src = option.image
      optionImage.alt = 'Option Image'
      optionImage.style.cssText = 'width:100%;max-width:320px;height:auto;cursor:pointer;'
      optionImage.onclick = function() {
        radioButton.checked = true
        optionImage.style.border = '3px solid #007bff'
        handleAnswerChange()
      }
      optionImage.onmouseover = function() { if (option.sound) playOptionSound(option.sound) }
      optionImage.onmouseout  = function() { if (!radioButton.checked) optionImage.style.border = 'none' }
      li.appendChild(optionImage)
    } else {
      var optionWithText = document.getElementById('options')
      optionWithText.style.display = 'grid'

      var optionTextButton = document.createElement('button')
      optionTextButton.className = 'btnOption'

      if (option.fraction) {
        const { whole, numerator, denominator } = option.fraction
        optionTextButton.innerHTML = `<span class="mixed-fraction"><span class="whole">${whole}</span><span class="fraction"><span class="numerator">${numerator}</span><span class="denominator">${denominator}</span></span></span>`
      } else {
        optionTextButton.innerHTML = option.text
      }

      optionTextButton.onclick = function() {
        radioButton.checked = true
        document.querySelectorAll('.btnOption').forEach(btn => {
          btn.style.backgroundColor = ''
          btn.style.border = ''
        })
        optionTextButton.style.backgroundColor = '#e3f2fd'
        optionTextButton.style.border = '2px solid #007bff'
        optionTextButton.style.color = 'black'
        handleAnswerChange()
      }
      li.appendChild(optionTextButton)
    }

    li.appendChild(radioButton)
    optionsElement.appendChild(li)
  })

  // Restore previously selected answer
  var previouslySelected = Ansgiven[index]
  if (previouslySelected !== null && previouslySelected !== undefined) {
    var prevEl = optionsElement.querySelector('input[name="answer"][value="' + previouslySelected + '"]')
    if (prevEl) {
      prevEl.checked = true
      var prevLi = prevEl.closest('li')
      if (prevLi) {
        prevLi.style.border = '3px solid #007bff'
        prevLi.style.borderRadius = '8px'
        selectedLi = prevLi
        var textBtn = prevLi.querySelector('.btnOption')
        if (textBtn) {
          textBtn.style.backgroundColor = '#e3f2fd'
          textBtn.style.border = '2px solid #007bff'
          textBtn.style.color = 'black'
        }
      }
    }
  }
}

// ─── Answer change handlers ───────────────────────────────────────────────────
function handleInputAnswerChange() {
  saveCurrentAnswer()
  document.getElementById('subbtn').style.display = 'inline-block'
  document.getElementById('nextbtn').style.display = 'none'
}

function handleAnswerChange() {
  saveCurrentAnswer()
  document.getElementById('subbtn').style.display = 'inline-block'
  document.getElementById('nextbtn').style.display = 'none'
}

function playOptionSound(option) { new Audio(option).play() }

function capitalizeFirstLetter(string) { return string.charAt(0).toUpperCase() + string.slice(1) }

function getOptionLabel(option) {
  if (option.endsWith && option.endsWith('.mp3')) {
    return capitalizeFirstLetter(option.split('/').pop().replace('.mp3', ''))
  }
  return option.text || option
}

// ─── Next question ────────────────────────────────────────────────────────────
function newques() {
  saveCurrentAnswer()
  saveToLocalStorage('currentQuestionIndex', i + 1)

  if (i === count - 1) {
    document.getElementById('questiondiv').style.textAlign = 'center'
    displayResults()
    document.getElementById('buttonContainer').style.display = 'none'
    saveToLocalStorage('currentQuestionIndex', null)
  } else {
    i++
    loadQuestion(i)
    document.getElementById('result').innerHTML = ''
    document.getElementById('subbtn').style.display = 'inline-block'
    document.getElementById('nextbtn').style.display = 'none'
    updateButtonVisibility()
    updateButtonStyles()
  }
}

// ─── Save current answer ──────────────────────────────────────────────────────
function saveCurrentAnswer() {
  var currentQuestion = questions[i]
  if (currentQuestion.input && Array.isArray(currentQuestion.input)) {
    var inputs = document.querySelectorAll('.answer-input')
    var inputAnswers = []
    var hasAnswer = false
    inputs.forEach(function(input) {
      var value = input.value.trim()
      inputAnswers.push(value)
      if (value !== '') hasAnswer = true
    })
    Ansgiven[i] = hasAnswer ? inputAnswers : null
  } else {
    var selectedAnswer = document.querySelector('input[name="answer"]:checked')
    Ansgiven[i] = selectedAnswer ? parseInt(selectedAnswer.value) : null
  }
  saveToLocalStorage('Ansgiven', Ansgiven)
}

// ─── Fraction display helper (for results page) ───────────────────────────────
function formatFractionForDisplay(option) {
  if (option && option.fraction) {
    const { whole, numerator, denominator } = option.fraction
    let html = '<span class="display-fraction">'
    if (whole !== undefined && whole !== '' && whole !== null) {
      html += `<span class="whole-part">${whole}</span><span class="fraction-part"><span class="numerator">${numerator}</span><span class="denominator">${denominator}</span></span>`
    } else {
      html += `<span class="fraction-part"><span class="numerator">${numerator}</span><span class="denominator">${denominator}</span></span>`
    }
    html += '</span>'
    return html
  }
  return option.text || option
}

// ─── Display results ──────────────────────────────────────────────────────────
function displayResults() {
  window.location.href = './graph.html'

  score = Ansgiven.reduce((total, answer, index) => {
    var currentQuestion = questions[index]
    var isCorrect = false
    if (currentQuestion.input && Array.isArray(currentQuestion.input)) {
      if (answer && Array.isArray(answer) && Array.isArray(currentQuestion.answer)) {
        isCorrect = currentQuestion.answer.every((correctAnswer, idx) =>
          answer[idx] && answer[idx].toLowerCase().trim() === correctAnswer.toLowerCase().trim()
        )
      }
    } else {
      isCorrect = answer === currentQuestion.answer
    }
    return isCorrect ? total + 1 : total
  }, 0)

  saveToLocalStorage(topicName + '_score', score)
  saveToLocalStorage(topicName + '_completed', 'true')

  var home = "<a href='./graph.html'><b class='btn btn-success next-btn-progress'>Click here to View Report</b></a><br>"
  saveToLocalStorage(topicName + '_results_content', home)

  // Group questions by story
  var questionGroups = []
  var currentGroup = { story: null, questions: [] }
  for (var j = 0; j < questions.length; j++) {
    if (questions[j].story !== currentGroup.story) {
      if (currentGroup.questions.length > 0) questionGroups.push(currentGroup)
      currentGroup = { story: questions[j].story, questions: [j] }
    } else {
      currentGroup.questions.push(j)
    }
  }
  if (currentGroup.questions.length > 0) questionGroups.push(currentGroup)

  var allPages = []

  questionGroups.forEach(function(group) {
    if (group.story) {
      allPages.push(
        "<div class='question-page' style='display:" + (allPages.length === 0 ? 'block' : 'none') + ";'>" +
        "<h2>Page " + (allPages.length + 1) + "</h2>" +
        "<div style='padding:20px;margin:20px 0;border-radius:8px;border-left:4px solid #699e19;'>" +
        "<strong style='color:#699e19;font-size:1.3em;'>For Questions " +
        (group.questions[0] + 1) + " to " + (group.questions[group.questions.length - 1] + 1) + ":</strong><br><br>" +
        "<div style='margin-top:10px;line-height:1.8;font-size:0.9em;'>" + group.story + "</div>" +
        "</div></div>"
      )
    }

    var questionsPerPage = 3
    var numPages = Math.ceil(group.questions.length / questionsPerPage)
    for (var p = 0; p < numPages; p++) {
      var start = p * questionsPerPage
      var end = Math.min(start + questionsPerPage, group.questions.length)
      var pageDiv = "<div class='question-page' style='display:" + (allPages.length === 0 ? 'block' : 'none') + ";'><h2>Page " + (allPages.length + 1) + "</h2>"

      for (var idx = start; idx < end; idx++) {
        var j = group.questions[idx]
        var q = questions[j]

        var questionDisplay = Array.isArray(q.question)
          ? q.question.map(part => typeof part === 'string' ? part : (part.fraction ? formatFractionForDisplay(part) : part)).join('')
          : q.question

        var questionImageContent = q.image
          ? "<br><img src='" + q.image + "' alt='Question Image' style='max-width:300px;max-height:200px;object-fit:contain;border-radius:8px;margin:10px 0;'><br>"
          : ''

        var ansContent = '', givenContent = ''

        if (q.input && Array.isArray(q.input)) {
          var correctAnswers = q.answer || []
          ansContent = correctAnswers.join(', ')
          var givenAnswers = Ansgiven[j]
          if (givenAnswers && Array.isArray(givenAnswers)) {
            var isCorrect = correctAnswers.every((ca, ci) => givenAnswers[ci] && givenAnswers[ci].toLowerCase().trim() === ca.toLowerCase().trim())
            givenContent = "<span style='color:" + (isCorrect ? 'inherit' : 'red') + ";'>" + givenAnswers.join(', ') + '</span>'
          } else {
            givenContent = "<span style='color:red'>Not Answered</span>"
          }
        } else {
          var ans = q.options[q.answer]
          var givenAnswer = Ansgiven[j] !== undefined ? q.options[Ansgiven[j]] : null
          ansContent = ans.image
            ? "<img src='" + ans.image + "' alt='Answer Image' style='width:120px;height:50px;'>"
            : (ans.fraction ? formatFractionForDisplay(ans) : getOptionLabel(ans))

          if (givenAnswer) {
            var isCorrect = Ansgiven[j] === q.answer
            if (givenAnswer.image) {
              givenContent = "<img src='" + givenAnswer.image + "' style='width:120px;height:50px;" + (isCorrect ? '' : 'border:2px solid red;') + "'>"
            } else if (givenAnswer.fraction) {
              givenContent = "<span style='color:" + (isCorrect ? 'inherit' : 'red') + ";'>" + formatFractionForDisplay(givenAnswer) + '</span>'
            } else {
              givenContent = "<span style='color:" + (isCorrect ? 'inherit' : 'red') + ";'>" + getOptionLabel(givenAnswer) + '</span>'
            }
          } else {
            givenContent = "<span style='color:red'>Not Answered</span>"
          }
        }

        pageDiv += 'Q.' + (j + 1) + ' ' + questionDisplay + questionImageContent + '<br>' +
          'Correct Answer: ' + ansContent + '<br>' +
          'Answer Given: ' + givenContent + '<br><br>'
      }
      pageDiv += '</div>'
      allPages.push(pageDiv)
    }
  })

  saveToLocalStorage(topicName + '_question_content', allPages.join(''))

  document.getElementById('picdiv').innerHTML = ''
  document.getElementById('picdiv').style.display = 'none'
  document.getElementById('questiondiv').style.display = 'none'
  document.getElementById('nextbtn').style.textAlign = 'center'

  confetti({ particleCount: 200, spread: 70, origin: { y: 0.6 } })
  new Audio('./assests/sounds/well-done.mp3').play()
}

function showPage(page) {
  document.querySelectorAll('.question-page').forEach((p, index) => {
    p.style.display = index === page ? 'block' : 'none'
  })
}

// ─── Check / submit answer ────────────────────────────────────────────────────
function checkAnswer() {
  submitSound.play()
  saveCurrentAnswer()
  saveToLocalStorage('currentQuestionIndex', i)
  document.getElementById('subbtn').style.display = 'none'
  document.getElementById('nextbtn').style.display = 'inline-block'
  updateButtonStyles()
}

function abc(x) {
  saveCurrentAnswer()
  i = x - 1
  saveToLocalStorage('currentQuestionIndex', i)
  loadQuestion(i)
  document.getElementById('result').innerHTML = ''
  document.getElementById('subbtn').style.display = 'inline-block'
  document.getElementById('nextbtn').style.display = 'none'
  updateButtonStyles()
}

function updateButtonVisibility() {
  var currentQuestion = questions[i]
  var hasAnswer = false
  if (currentQuestion.input && Array.isArray(currentQuestion.input)) {
    document.querySelectorAll('.answer-input').forEach(function(input) {
      if (input.value.trim() !== '') hasAnswer = true
    })
  } else {
    hasAnswer = document.querySelector('input[name="answer"]:checked') !== null
  }
  document.getElementById('subbtn').style.display = hasAnswer ? 'inline-block' : 'none'
  document.getElementById('nextbtn').style.display = 'none'
}

function updateButtonStyles() {
  var buttonContainer = document.getElementById('buttonContainer')
  if (!buttonContainer) { console.error('Button container not found'); return }
  var buttons = buttonContainer.getElementsByTagName('button')
  for (var j = 0; j < buttons.length; j++) {
    buttons[j].classList.remove('answered-btn', 'current-btn', 'unanswered-btn')
  }
  for (var j = 0; j < buttons.length; j++) {
    var answer = Ansgiven[j]
    var hasValidAnswer = Array.isArray(answer)
      ? answer.some(val => val && val.trim() !== '')
      : (answer !== null && answer !== undefined)
    if (j !== i) {
      buttons[j].classList.add(hasValidAnswer ? 'answered-btn' : 'unanswered-btn')
    }
  }
}

function updateButtonText() {
  var nextButton = document.getElementById('nextbtn')
  if (i === count - 1) {
    nextButton.innerHTML = 'FINISH TEST'
    nextButton.onclick = function() { newques() }
  } else {
    nextButton.innerHTML = 'Next'
  }
}