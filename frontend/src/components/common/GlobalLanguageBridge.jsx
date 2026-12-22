import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import en from '../../i18n/en.json'
import hi from '../../i18n/hi.json'

const flattenPairs = (english, hindi, target = new Map()) => {
  Object.keys(english || {}).forEach((key) => {
    const enValue = english[key]
    const hiValue = hindi?.[key]
    if (typeof enValue === 'string' && typeof hiValue === 'string') target.set(enValue.trim(), hiValue)
    else if (enValue && typeof enValue === 'object') flattenPairs(enValue, hiValue, target)
  })
  return target
}

const translations = flattenPairs(en, hi)
;[
  ['Welcome Back', 'वापस स्वागत है'], ['Email', 'ईमेल'], ['Password', 'पासवर्ड'], ['Forgot Password?', 'पासवर्ड भूल गए?'],
  ['Signing in...', 'लॉगिन हो रहा है...'], ['Don\'t have an account?', 'अकाउंट नहीं है?'], ['View all', 'सभी देखें'],
  ['Search categories...', 'श्रेणियाँ खोजें...'], ['Open in Shop', 'शॉप में खोलें'], ['Products', 'उत्पाद'],
  ['No products in this category yet', 'इस श्रेणी में अभी कोई उत्पाद नहीं है'], ['Choose another category above.', 'ऊपर कोई दूसरी श्रेणी चुनें।'],
  ['Free Delivery', 'मुफ़्त डिलीवरी'], ['Secure Payment', 'सुरक्षित भुगतान'], ['Fast Delivery', 'तेज़ डिलीवरी'],
  ['Product Name', 'उत्पाद का नाम'], ['Stock', 'स्टॉक'], ['Refundable', 'रिफंड योग्य'], ['Refundable product', 'रिफंड योग्य उत्पाद'],
  ['Non-refundable product', 'रिफंड योग्य नहीं'], ['Yes', 'हाँ'], ['No', 'नहीं'], ['Customer Reviews', 'ग्राहक समीक्षाएँ'],
  ['Add your review', 'अपनी समीक्षा जोड़ें'], ['Delivered order', 'डिलीवर किया गया ऑर्डर'], ['Rating', 'रेटिंग'],
  ['Review title (optional)', 'समीक्षा शीर्षक (वैकल्पिक)'], ['Share your experience', 'अपना अनुभव साझा करें'],
  ['Submit Review', 'समीक्षा जमा करें'], ['Submitting...', 'जमा हो रहा है...'], ['Verified purchase', 'सत्यापित खरीद'],
  ['View Offer', 'ऑफर देखें'], ['Featured offer', 'विशेष ऑफर'], ['Order Items', 'ऑर्डर के उत्पाद'], ['Unit Price', 'इकाई मूल्य'],
  ['Qty', 'मात्रा'], ['Amount', 'राशि'], ['Order Status', 'ऑर्डर स्थिति'], ['Placed', 'ऑर्डर किया गया'], ['Confirmed', 'पुष्टि हुई'],
  ['Packed', 'पैक किया गया'], ['Assigned', 'असाइन किया गया'], ['Picked Up', 'उठाया गया'], ['Out For Delivery', 'डिलीवरी के लिए निकला'],
  ['Delivered', 'डिलीवर हुआ'], ['Cancelled', 'रद्द किया गया'], ['Print', 'प्रिंट'], ['Invoice', 'चालान'], ['Refresh', 'रीफ्रेश'],
  ['Total Orders', 'कुल ऑर्डर'], ['Processing', 'प्रक्रिया में'], ['All Status', 'सभी स्थितियाँ'], ['Newest First', 'नवीनतम पहले'],
  ['Oldest First', 'पुराने पहले'], ['Highest Amount', 'अधिक राशि पहले'], ['Lowest Amount', 'कम राशि पहले'], ['Product', 'उत्पाद'],
].forEach(([a, b]) => translations.set(a, b))

const translatedText = new WeakMap()
const translatedAttrs = new WeakMap()
const ATTRS = ['placeholder', 'title', 'aria-label']

const dynamicTranslate = (value) => {
  const trimmed = String(value || '').trim()
  if (translations.has(trimmed)) return translations.get(trimmed)
  const itemMatch = trimmed.match(/^(\d+) items?$/i)
  if (itemMatch) return `${itemMatch[1]} उत्पाद`
  const productMatch = trimmed.match(/^(\d+) products?$/i)
  if (productMatch) return `${productMatch[1]} उत्पाद`
  const reviewMatch = trimmed.match(/^\((\d+) reviews?\)$/i)
  if (reviewMatch) return `(${reviewMatch[1]} समीक्षाएँ)`
  return null
}

const translateTree = (root, hindiMode) => {
  if (!root) return
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const nodes = []
  while (walker.nextNode()) nodes.push(walker.currentNode)

  nodes.forEach((node) => {
    const parent = node.parentElement
    if (!parent || ['SCRIPT', 'STYLE', 'CODE', 'PRE'].includes(parent.tagName)) return
    const record = translatedText.get(node)

    if (!hindiMode) {
      if (record && node.nodeValue === record.translated) node.nodeValue = record.original
      if (record) translatedText.delete(node)
      return
    }

    if (record && node.nodeValue === record.translated) return
    const current = node.nodeValue || ''
    const translated = dynamicTranslate(current)
    if (!translated) return
    const prefix = current.match(/^\s*/)?.[0] || ''
    const suffix = current.match(/\s*$/)?.[0] || ''
    const nextValue = `${prefix}${translated}${suffix}`
    if (current !== nextValue) {
      translatedText.set(node, { original: current, translated: nextValue })
      node.nodeValue = nextValue
    }
  })

  const elements = root.querySelectorAll ? [root, ...root.querySelectorAll('*')] : []
  elements.forEach((element) => {
    if (!(element instanceof Element)) return
    let records = translatedAttrs.get(element)
    if (!records) { records = {}; translatedAttrs.set(element, records) }

    ATTRS.forEach((attr) => {
      if (!element.hasAttribute(attr)) return
      const current = element.getAttribute(attr)
      const record = records[attr]

      if (!hindiMode) {
        if (record && current === record.translated) element.setAttribute(attr, record.original)
        delete records[attr]
        return
      }

      if (record && current === record.translated) return
      const translated = dynamicTranslate(current)
      if (translated && translated !== current) {
        records[attr] = { original: current, translated }
        element.setAttribute(attr, translated)
      }
    })
  })
}
const GlobalLanguageBridge = () => {
  const { i18n } = useTranslation()
  const hindiMode = (i18n.resolvedLanguage || i18n.language || '').startsWith('hi')

  useEffect(() => {
    let scheduled = false
    const apply = () => {
      scheduled = false
      translateTree(document.body, hindiMode)
    }
    const schedule = () => {
      if (scheduled) return
      scheduled = true
      requestAnimationFrame(apply)
    }
    apply()
    const observer = new MutationObserver(schedule)
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS })
    return () => observer.disconnect()
  }, [hindiMode])

  return null
}

export default GlobalLanguageBridge
