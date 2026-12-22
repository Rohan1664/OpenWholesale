import { useState, useEffect } from 'react'
import {
  FiSave,
  FiPlus,
  FiTrash2,
  FiHome,
  FiPhone,
  FiShield,
  FiFileText,
  FiUsers,
  FiCheckCircle,
  FiAlertCircle,
} from 'react-icons/fi'
import toast from 'react-hot-toast'
import pageContentService from '../../services/pageContentService'
import Loader from '../../components/common/Loader'
import ReloadButton from '../../components/admin/ReloadButton'
import { CACHE_TTL, adminCacheKey, invalidateAdminCache, readAdminCache, writeAdminCache } from '../../stores/useAdminCacheStore'

const TABS = [
  { id: 'home', label: 'Home Page', icon: FiHome },
  { id: 'about', label: 'About Us', icon: FiUsers },
  { id: 'contact', label: 'Contact', icon: FiPhone },
  { id: 'terms', label: 'Terms & Conditions', icon: FiFileText },
  { id: 'privacy', label: 'Privacy Policy', icon: FiShield },
]

// =========================================================================
// SHARED STATS COMPONENT - Used by both Home and About tabs
// =========================================================================
const StatsSection = ({ stats, onStatsChange, label = 'Impact Counters / Stats', placeholder = 'Stats highlighted below the hero section' }) => {
  const handleStatChange = (index, field, val) => {
    const updated = [...stats]
    updated[index] = { ...updated[index], [field]: val }
    onStatsChange(updated)
  }

  const addStat = () => {
    onStatsChange([...stats, { value: '', label: '' }])
  }

  const removeStat = (index) => {
    onStatsChange(stats.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-3 pt-4 border-t border-border">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-dark">{label}</h3>
          <p className="text-xs text-secondary">{placeholder}</p>
        </div>
        <button
          type="button"
          onClick={addStat}
          className="btn-secondary inline-flex items-center gap-1.5 text-xs py-1.5 px-3"
        >
          <FiPlus className="h-3.5 w-3.5" /> Add Stat
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {stats.map((stat, idx) => (
          <div key={idx} className="flex items-center gap-2 rounded-xl border border-border p-3 bg-cream-light/40">
            <div className="flex-1 space-y-2">
              <input
                type="text"
                value={stat.value || ''}
                onChange={(e) => handleStatChange(idx, 'value', e.target.value)}
                placeholder="Value (e.g. 10,000+)"
                className="w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm font-bold text-primary focus:outline-none"
              />
              <input
                type="text"
                value={stat.label || ''}
                onChange={(e) => handleStatChange(idx, 'label', e.target.value)}
                placeholder="Label (e.g. Happy Businesses)"
                className="w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs text-secondary focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => removeStat(idx)}
              className="text-red-500 hover:text-red-700 p-1.5 rounded-lg hover:bg-red-50"
            >
              <FiTrash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

// =========================================================================
// SHARED FEATURES COMPONENT
// =========================================================================
const FeaturesSection = ({ features, onChange, label = 'Why Choose Us / Features', placeholder = 'Key value propositions displayed on the home page' }) => {
  const handleFeatureChange = (index, field, val) => {
    const updated = [...features]
    updated[index] = { ...updated[index], [field]: val }
    onChange({ features: updated })
  }

  const addFeature = () => {
    onChange({ features: [...features, { title: '', description: '' }] })
  }

  const removeFeature = (index) => {
    onChange({ features: features.filter((_, i) => i !== index) })
  }

  return (
    <div className="space-y-3 pt-4 border-t border-border">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-dark">{label}</h3>
          <p className="text-xs text-secondary">{placeholder}</p>
        </div>
        <button
          type="button"
          onClick={addFeature}
          className="btn-secondary inline-flex items-center gap-1.5 text-xs py-1.5 px-3"
        >
          <FiPlus className="h-3.5 w-3.5" /> Add Feature
        </button>
      </div>

      <div className="space-y-2.5">
        {features.map((item, idx) => (
          <div key={idx} className="flex items-start gap-3 rounded-xl border border-border p-3 bg-cream-light/30">
            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-2">
              <input
                type="text"
                value={item.title || ''}
                onChange={(e) => handleFeatureChange(idx, 'title', e.target.value)}
                placeholder="Feature Title (e.g. Best Wholesale Prices)"
                className="rounded-lg border border-border bg-white px-3 py-1.5 text-sm font-semibold focus:outline-none"
              />
              <input
                type="text"
                value={item.description || ''}
                onChange={(e) => handleFeatureChange(idx, 'description', e.target.value)}
                placeholder="Feature Description"
                className="md:col-span-2 rounded-lg border border-border bg-white px-3 py-1.5 text-sm text-secondary focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => removeFeature(idx)}
              className="text-red-500 hover:text-red-700 p-1.5 rounded-lg hover:bg-red-50 mt-1"
            >
              <FiTrash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

// =========================================================================
// SHARED CONTACT INFO COMPONENT - Used across Home, About, and Contact tabs
// =========================================================================
const SharedContactInfoSection = ({ contactInfo, onContactInfoChange }) => {
  const handleFieldChange = (field, value) => {
    onContactInfoChange({ ...contactInfo, [field]: value })
  }

  return (
    <div className="space-y-3 pt-4 border-t border-border">
      <div>
        <h3 className="text-base font-bold text-dark">Contact Information (Shared)</h3>
        <p className="text-xs text-secondary">
          ⚡ These details are shared across Home, About, and Contact pages
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-secondary uppercase mb-1">Company Display Name</label>
          <input
            type="text"
            value={contactInfo.companyName || ''}
            onChange={(e) => handleFieldChange('companyName', e.target.value)}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
            placeholder="e.g. OpenWholesale"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-secondary uppercase mb-1">Tagline</label>
          <input
            type="text"
            value={contactInfo.tagline || ''}
            onChange={(e) => handleFieldChange('tagline', e.target.value)}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
            placeholder="e.g. A demo wholesale grocery marketplace"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-secondary uppercase mb-1">WhatsApp Number</label>
          <input
            type="text"
            value={contactInfo.whatsappNumber || ''}
            onChange={(e) => handleFieldChange('whatsappNumber', e.target.value)}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
            placeholder="Enter a demo contact number"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-secondary uppercase mb-1">WhatsApp Contact Name</label>
          <input
            type="text"
            value={contactInfo.whatsappLabel || ''}
            onChange={(e) => handleFieldChange('whatsappLabel', e.target.value)}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
            placeholder="e.g. Sales Team"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-secondary uppercase mb-1">Support Email</label>
          <input
            type="email"
            value={contactInfo.email || ''}
            onChange={(e) => handleFieldChange('email', e.target.value)}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
            placeholder="e.g. support@example.invalid"
          />
        </div>
      </div>
    </div>
  )
}

const PageContentManager = () => {
  const [activeTab, setActiveTab] = useState('home')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [allPagesData, setAllPagesData] = useState({})
  
  // Shared stats state - used across Home and About pages
  const [sharedStats, setSharedStats] = useState([])
  
  // Shared contact info state - used across Home, About, and Contact pages
  const [sharedContactInfo, setSharedContactInfo] = useState({
    companyName: '',
    tagline: '',
    whatsappNumber: '',
    whatsappLabel: '',
    email: '',
  })

  useEffect(() => {
    fetchAllPages()
  }, [])

  const applyPageData = (data) => {
    setAllPagesData(data || {})
    const homeStats = data?.home?.stats || []
    const aboutStats = data?.about?.stats || []
    setSharedStats(homeStats.length > 0 ? homeStats : aboutStats)

    const contactData = data?.contact || {}
    const aboutData = data?.about || {}
    const homeData = data?.home || {}
    setSharedContactInfo({
      companyName: contactData.companyName || aboutData.companyName || homeData.companyName || '',
      tagline: contactData.tagline || aboutData.tagline || homeData.tagline || '',
      whatsappNumber: contactData.whatsappNumber || aboutData.whatsappNumber || homeData.whatsappNumber || '',
      whatsappLabel: contactData.whatsappLabel || aboutData.whatsappLabel || homeData.whatsappLabel || '',
      email: contactData.email || aboutData.email || homeData.email || '',
    })
  }

  const fetchAllPages = async (force = false) => {
    const cacheKey = adminCacheKey('page-content')
    if (!force) {
      const cached = readAdminCache(cacheKey, CACHE_TTL.TWELVE_HOURS)
      if (cached) { applyPageData(cached); setLoading(false); return }
    }
    setLoading(true)
    try {
      const response = await pageContentService.getAllPageContents()
      if (response?.data) {
        applyPageData(response.data)
        writeAdminCache(cacheKey, response.data)
      }
    } catch (error) {
      console.error('Failed to load page contents:', error)
      toast.error('Failed to load page contents. Using defaults.')
    } finally {
      setLoading(false)
    }
  }

  const currentContent = allPagesData[activeTab] || {}

  const updateCurrentContent = (updater) => {
    setAllPagesData((prev) => {
      const updated = typeof updater === 'function' ? updater(prev[activeTab] || {}) : { ...(prev[activeTab] || {}), ...updater }
      return { ...prev, [activeTab]: updated }
    })
  }

  // Update stats in both home and about pages
  const updateSharedStats = (newStats) => {
    setSharedStats(newStats)
    setAllPagesData((prev) => ({
      ...prev,
      home: { ...prev.home, stats: newStats },
      about: { ...prev.about, stats: newStats }
    }))
  }

  // Update contact info in home, about, and contact pages
  const updateSharedContactInfo = (newContactInfo) => {
    setSharedContactInfo(newContactInfo)
    setAllPagesData((prev) => ({
      ...prev,
      home: { ...prev.home, ...newContactInfo },
      about: { ...prev.about, ...newContactInfo },
      contact: { ...prev.contact, ...newContactInfo }
    }))
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const promises = []
      
      // Prepare shared data for home and about
      const homeData = {
        ...allPagesData.home,
        stats: sharedStats,
        ...sharedContactInfo,
      }
      const aboutData = {
        ...allPagesData.about,
        stats: sharedStats,
        ...sharedContactInfo,
      }
      const contactData = {
        ...allPagesData.contact,
        ...sharedContactInfo,
      }
      
      // Update home page with shared stats and contact info
      if (allPagesData.home) {
        promises.push(
          pageContentService.updatePageContent('home', {
            title: 'Home Page',
            content: homeData,
          })
        )
      }
      
      // Update about page with shared stats and contact info
      if (allPagesData.about) {
        promises.push(
          pageContentService.updatePageContent('about', {
            title: 'About Page',
            content: aboutData,
          })
        )
      }
      
      // Update contact page with shared contact info
      if (allPagesData.contact) {
        promises.push(
          pageContentService.updatePageContent('contact', {
            title: 'Contact Page',
            content: contactData,
          })
        )
      }
      
      // Save current tab content for terms and privacy
      if (activeTab === 'terms' || activeTab === 'privacy') {
        promises.push(
          pageContentService.updatePageContent(activeTab, {
            title: `${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Page`,
            content: currentContent,
          })
        )
      }
      
      await Promise.all(promises)
      invalidateAdminCache('page-content')
      await fetchAllPages(true)
      toast.success(`Content saved successfully with shared data!`)
    } catch (error) {
      console.error('Failed to save page content:', error)
      toast.error(error?.response?.data?.message || 'Failed to save changes. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <Loader />
  }

  const isSharedTab = activeTab === 'home' || activeTab === 'about' || activeTab === 'contact'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dark">Page Content Management</h1>
          <p className="text-sm text-secondary">
            Customize information displayed across the Contact, About, Terms, Privacy Policy, and Home pages.
          </p>
          {isSharedTab && (
            <p className="text-xs text-primary mt-1">
              ⚡ Stats and contact info are shared across Home, About, and Contact pages
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <ReloadButton onClick={() => fetchAllPages(true)} loading={loading || saving} />
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="btn-primary inline-flex items-center gap-2 text-sm"
          >
            {saving ? (
              <>
                <svg className="h-4 w-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Saving...
              </>
            ) : (
              <>
                <FiSave className="h-4 w-4" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {TABS.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                isActive
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-white text-secondary hover:bg-cream hover:text-dark'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab Panels */}
      <div className="bg-white rounded-2xl border border-border p-6 shadow-soft space-y-6">
        {activeTab === 'home' && (
          <HomeTabForm
            content={currentContent}
            onChange={updateCurrentContent}
            sharedStats={sharedStats}
            onStatsChange={updateSharedStats}
            sharedContactInfo={sharedContactInfo}
            onContactInfoChange={updateSharedContactInfo}
          />
        )}
        {activeTab === 'about' && (
          <AboutTabForm
            content={currentContent}
            onChange={updateCurrentContent}
            sharedStats={sharedStats}
            onStatsChange={updateSharedStats}
            sharedContactInfo={sharedContactInfo}
            onContactInfoChange={updateSharedContactInfo}
          />
        )}
        {activeTab === 'contact' && (
          <ContactTabForm
            content={currentContent}
            onChange={updateCurrentContent}
            sharedContactInfo={sharedContactInfo}
            onContactInfoChange={updateSharedContactInfo}
          />
        )}
        {activeTab === 'terms' && (
          <TermsTabForm
            content={currentContent}
            onChange={updateCurrentContent}
          />
        )}
        {activeTab === 'privacy' && (
          <PrivacyTabForm
            content={currentContent}
            onChange={updateCurrentContent}
          />
        )}

        {/* Bottom Save Bar */}
        <div className="flex justify-end pt-4 border-t border-border">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="btn-primary inline-flex items-center gap-2"
          >
            <FiSave className="h-4 w-4" />
            {saving ? 'Saving...' : `Save ${TABS.find((t) => t.id === activeTab)?.label}`}
          </button>
        </div>
      </div>
    </div>
  )
}

/* =========================================================================
   1. HOME TAB FORM - Using shared stats and contact info
   ========================================================================= */
const HomeTabForm = ({ content, onChange, sharedStats, onStatsChange, sharedContactInfo, onContactInfoChange }) => {
  const features = content?.features || []

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-bold text-dark border-b border-border pb-2">Hero Section</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-secondary uppercase mb-1">Badge Text</label>
          <input
            type="text"
            value={content.heroBadge || ''}
            onChange={(e) => onChange({ heroBadge: e.target.value })}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
            placeholder="e.g. Your Trusted Wholesale Partner"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-secondary uppercase mb-1">Main Heading</label>
          <input
            type="text"
            value={content.heroTitle || ''}
            onChange={(e) => onChange({ heroTitle: e.target.value })}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
            placeholder="e.g. Wholesale Grocery Shopping"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-secondary uppercase mb-1">Highlighted Word</label>
          <input
            type="text"
            value={content.heroHighlight || ''}
            onChange={(e) => onChange({ heroHighlight: e.target.value })}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
            placeholder="e.g. Simplified"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-secondary uppercase mb-1">Hero Subtitle / Description</label>
        <textarea
          rows="3"
          value={content.heroSubtitle || ''}
          onChange={(e) => onChange({ heroSubtitle: e.target.value })}
          className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
          placeholder="Brief description under the main heading..."
        />
      </div>

      {/* Shared Stats Section */}
      <StatsSection 
        stats={sharedStats} 
        onStatsChange={onStatsChange}
        label="Impact Counters / Stats"
        placeholder="Stats highlighted below the hero section (shared with About page)"
      />

      {/* Features Section */}
      <FeaturesSection 
        features={features} 
        onChange={onChange}
        label="Why Choose Us / Features"
        placeholder="Key value propositions displayed on the home page"
      />

      {/* Shared Contact Info Section */}
      <SharedContactInfoSection 
        contactInfo={sharedContactInfo}
        onContactInfoChange={onContactInfoChange}
      />
    </div>
  )
}

/* =========================================================================
   2. ABOUT TAB FORM - Using shared stats and contact info
   ========================================================================= */
const AboutTabForm = ({ content, onChange, sharedStats, onStatsChange, sharedContactInfo, onContactInfoChange }) => {
  const storyParagraphs = content?.storyParagraphs || []
  const coreValues = content?.coreValues || []
  const whyChooseUs = content?.whyChooseUs || []

  const handleParagraphChange = (idx, val) => {
    const updated = [...storyParagraphs]
    updated[idx] = val
    onChange({ storyParagraphs: updated })
  }

  const addParagraph = () => {
    onChange({ storyParagraphs: [...storyParagraphs, ''] })
  }

  const removeParagraph = (idx) => {
    onChange({ storyParagraphs: storyParagraphs.filter((_, i) => i !== idx) })
  }

  const handleValueChange = (idx, field, val) => {
    const updated = [...coreValues]
    updated[idx] = { ...updated[idx], [field]: val }
    onChange({ coreValues: updated })
  }

  const addCoreValue = () => {
    onChange({ coreValues: [...coreValues, { title: '', description: '' }] })
  }

  const removeCoreValue = (idx) => {
    onChange({ coreValues: coreValues.filter((_, i) => i !== idx) })
  }

  const handleWhyChange = (idx, field, val) => {
    const updated = [...whyChooseUs]
    updated[idx] = { ...updated[idx], [field]: val }
    onChange({ whyChooseUs: updated })
  }

  const addWhy = () => {
    onChange({ whyChooseUs: [...whyChooseUs, { title: '', description: '' }] })
  }

  const removeWhy = (idx) => {
    onChange({ whyChooseUs: whyChooseUs.filter((_, i) => i !== idx) })
  }

  return (
    <div className="space-y-6">
      {/* Hero */}
      <h2 className="text-lg font-bold text-dark border-b border-border pb-2">Hero Section</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-secondary uppercase mb-1">Badge Text</label>
          <input
            type="text"
            value={content.heroBadge || ''}
            onChange={(e) => onChange({ heroBadge: e.target.value })}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
            placeholder="e.g. About Us"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-secondary uppercase mb-1">Hero Title</label>
          <input
            type="text"
            value={content.heroTitle || ''}
            onChange={(e) => onChange({ heroTitle: e.target.value })}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
            placeholder="e.g. Your Trusted Wholesale Partner"
          />
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold text-secondary uppercase mb-1">Hero Subtitle</label>
        <textarea
          rows="2"
          value={content.heroSubtitle || ''}
          onChange={(e) => onChange({ heroSubtitle: e.target.value })}
          className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
          placeholder="Brief intro paragraph..."
        />
      </div>

      {/* Story */}
      <div className="space-y-3 pt-4 border-t border-border">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-dark">Our Story Section</h3>
            <p className="text-xs text-secondary">The company journey and vision paragraphs</p>
          </div>
          <button
            type="button"
            onClick={addParagraph}
            className="btn-secondary inline-flex items-center gap-1.5 text-xs py-1.5 px-3"
          >
            <FiPlus className="h-3.5 w-3.5" /> Add Paragraph
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-secondary uppercase mb-1">Story Heading</label>
          <input
            type="text"
            value={content.storyTitle || ''}
            onChange={(e) => onChange({ storyTitle: e.target.value })}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none mb-3"
            placeholder="e.g. Building a Wholesale Revolution"
          />
        </div>

        <div className="space-y-3">
          {storyParagraphs.map((para, idx) => (
            <div key={idx} className="flex items-start gap-3">
              <span className="mt-2 text-xs font-bold text-secondary">#{idx + 1}</span>
              <textarea
                rows="2"
                value={para}
                onChange={(e) => handleParagraphChange(idx, e.target.value)}
                className="flex-1 rounded-xl border border-border px-3.5 py-2 text-sm focus:border-primary focus:outline-none"
                placeholder={`Paragraph ${idx + 1}...`}
              />
              <button
                type="button"
                onClick={() => removeParagraph(idx)}
                className="text-red-500 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 mt-1"
              >
                <FiTrash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Core Values */}
      <div className="space-y-3 pt-4 border-t border-border">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-dark">Core Values</h3>
            <p className="text-xs text-secondary">Values guiding the company</p>
          </div>
          <button
            type="button"
            onClick={addCoreValue}
            className="btn-secondary inline-flex items-center gap-1.5 text-xs py-1.5 px-3"
          >
            <FiPlus className="h-3.5 w-3.5" /> Add Value
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {coreValues.map((val, idx) => (
            <div key={idx} className="rounded-xl border border-border p-3.5 bg-cream-light/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-primary">Value #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeCoreValue(idx)}
                  className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50"
                >
                  <FiTrash2 className="h-4 w-4" />
                </button>
              </div>
              <input
                type="text"
                value={val.title || ''}
                onChange={(e) => handleValueChange(idx, 'title', e.target.value)}
                placeholder="Title (e.g. Customer First)"
                className="w-full rounded-lg border border-border bg-white px-3 py-1.5 text-sm font-semibold focus:outline-none"
              />
              <textarea
                rows="2"
                value={val.description || ''}
                onChange={(e) => handleValueChange(idx, 'description', e.target.value)}
                placeholder="Description"
                className="w-full rounded-lg border border-border bg-white px-3 py-1.5 text-xs text-secondary focus:outline-none"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Shared Stats Section */}
      <StatsSection 
        stats={sharedStats} 
        onStatsChange={onStatsChange}
        label="Impact Counters / Stats"
        placeholder="Numbers shown on the About page (shared with Home page)"
      />

      {/* What Sets Us Apart */}
      <div className="space-y-3 pt-4 border-t border-border">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-dark">What Sets Us Apart</h3>
            <p className="text-xs text-secondary">Points explaining why customers choose us</p>
          </div>
          <button
            type="button"
            onClick={addWhy}
            className="btn-secondary inline-flex items-center gap-1.5 text-xs py-1.5 px-3"
          >
            <FiPlus className="h-3.5 w-3.5" /> Add Item
          </button>
        </div>

        <div className="space-y-2.5">
          {whyChooseUs.map((item, idx) => (
            <div key={idx} className="flex items-start gap-3 rounded-xl border border-border p-3 bg-cream-light/30">
              <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={item.title || ''}
                  onChange={(e) => handleWhyChange(idx, 'title', e.target.value)}
                  placeholder="Title (e.g. Best Wholesale Prices)"
                  className="rounded-lg border border-border bg-white px-3 py-1.5 text-sm font-semibold focus:outline-none"
                />
                <input
                  type="text"
                  value={item.description || ''}
                  onChange={(e) => handleWhyChange(idx, 'description', e.target.value)}
                  placeholder="Description"
                  className="md:col-span-2 rounded-lg border border-border bg-white px-3 py-1.5 text-sm text-secondary focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => removeWhy(idx)}
                className="text-red-500 hover:text-red-700 p-1.5 rounded-lg hover:bg-red-50 mt-1"
              >
                <FiTrash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Shared Contact Info Section */}
      <SharedContactInfoSection 
        contactInfo={sharedContactInfo}
        onContactInfoChange={onContactInfoChange}
      />
    </div>
  )
}

/* =========================================================================
   3. CONTACT TAB FORM - Using shared contact info
   ========================================================================= */
const ContactTabForm = ({ content, onChange, sharedContactInfo, onContactInfoChange }) => {
  const addressLines = content?.addressLines || []
  const contactPersons = content?.contactPersons || []
  const businessHours = content?.businessHours || []

  const handleAddressLineChange = (idx, val) => {
    const updated = [...addressLines]
    updated[idx] = val
    onChange({ addressLines: updated })
  }

  const addAddressLine = () => {
    onChange({ addressLines: [...addressLines, ''] })
  }

  const removeAddressLine = (idx) => {
    onChange({ addressLines: addressLines.filter((_, i) => i !== idx) })
  }

  const handlePersonChange = (idx, field, val) => {
    const updated = [...contactPersons]
    updated[idx] = { ...updated[idx], [field]: val }
    onChange({ contactPersons: updated })
  }

  const addPerson = () => {
    onChange({ contactPersons: [...contactPersons, { name: '', phone: '' }] })
  }

  const removePerson = (idx) => {
    onChange({ contactPersons: contactPersons.filter((_, i) => i !== idx) })
  }

  const handleHoursChange = (idx, val) => {
    const updated = [...businessHours]
    updated[idx] = val
    onChange({ businessHours: updated })
  }

  const addHours = () => {
    onChange({ businessHours: [...businessHours, ''] })
  }

  const removeHours = (idx) => {
    onChange({ businessHours: businessHours.filter((_, i) => i !== idx) })
  }

  return (
    <div className="space-y-6">
      {/* Hero & Company Info */}
      <h2 className="text-lg font-bold text-dark border-b border-border pb-2">Hero & Header</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-secondary uppercase mb-1">Badge Text</label>
          <input
            type="text"
            value={content.heroBadge || ''}
            onChange={(e) => onChange({ heroBadge: e.target.value })}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
            placeholder="e.g. Get in Touch"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-secondary uppercase mb-1">Hero Title</label>
          <input
            type="text"
            value={content.heroTitle || ''}
            onChange={(e) => onChange({ heroTitle: e.target.value })}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
            placeholder="e.g. Let's Connect"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-secondary uppercase mb-1">Hero Subtitle</label>
        <textarea
          rows="2"
          value={content.heroSubtitle || ''}
          onChange={(e) => onChange({ heroSubtitle: e.target.value })}
          className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
          placeholder="Brief prompt for contacting us..."
        />
      </div>

      {/* Shared Contact Info Section - Company name, tagline, WhatsApp, email */}
      <SharedContactInfoSection 
        contactInfo={sharedContactInfo}
        onContactInfoChange={onContactInfoChange}
      />

      {/* Contact Persons */}
      <div className="space-y-3 pt-4 border-t border-border">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-dark">Contact Persons & Direct Call Lines</h3>
            <p className="text-xs text-secondary">Names and phone numbers shown for quick calling</p>
          </div>
          <button
            type="button"
            onClick={addPerson}
            className="btn-secondary inline-flex items-center gap-1.5 text-xs py-1.5 px-3"
          >
            <FiPlus className="h-3.5 w-3.5" /> Add Contact Person
          </button>
        </div>

        <div className="space-y-2.5">
          {contactPersons.map((p, idx) => (
            <div key={idx} className="flex items-center gap-3 rounded-xl border border-border p-3 bg-cream-light/30">
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={p.name || ''}
                  onChange={(e) => handlePersonChange(idx, 'name', e.target.value)}
                  placeholder="Person Name (e.g. Support Team)"
                  className="rounded-lg border border-border bg-white px-3 py-1.5 text-sm font-semibold focus:outline-none"
                />
                <input
                  type="text"
                  value={p.phone || ''}
                  onChange={(e) => handlePersonChange(idx, 'phone', e.target.value)}
                  placeholder="Enter a demo contact number"
                  className="rounded-lg border border-border bg-white px-3 py-1.5 text-sm focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => removePerson(idx)}
                className="text-red-500 hover:text-red-700 p-1.5 rounded-lg hover:bg-red-50"
              >
                <FiTrash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Address Lines */}
      <div className="space-y-3 pt-4 border-t border-border">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-dark">Physical Address Lines</h3>
            <p className="text-xs text-secondary">Address displayed line by line on the Contact page</p>
          </div>
          <button
            type="button"
            onClick={addAddressLine}
            className="btn-secondary inline-flex items-center gap-1.5 text-xs py-1.5 px-3"
          >
            <FiPlus className="h-3.5 w-3.5" /> Add Line
          </button>
        </div>

        <div className="space-y-2">
          {addressLines.map((line, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={line}
                onChange={(e) => handleAddressLineChange(idx, e.target.value)}
                placeholder={`Address Line ${idx + 1}`}
                className="flex-1 rounded-xl border border-border px-3.5 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => removeAddressLine(idx)}
                className="text-red-500 hover:text-red-700 p-2 rounded-lg hover:bg-red-50"
              >
                <FiTrash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Business Hours */}
      <div className="space-y-3 pt-4 border-t border-border">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-dark">Business Hours</h3>
            <p className="text-xs text-secondary">Operating schedule displayed on cards</p>
          </div>
          <button
            type="button"
            onClick={addHours}
            className="btn-secondary inline-flex items-center gap-1.5 text-xs py-1.5 px-3"
          >
            <FiPlus className="h-3.5 w-3.5" /> Add Timing Line
          </button>
        </div>

        <div className="space-y-2">
          {businessHours.map((line, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={line}
                onChange={(e) => handleHoursChange(idx, e.target.value)}
                placeholder="e.g. Monday - Saturday: 9:00 AM - 8:00 PM"
                className="flex-1 rounded-xl border border-border px-3.5 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => removeHours(idx)}
                className="text-red-500 hover:text-red-700 p-2 rounded-lg hover:bg-red-50"
              >
                <FiTrash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* =========================================================================
   4. TERMS & CONDITIONS TAB FORM
   ========================================================================= */
const TermsTabForm = ({ content, onChange }) => {
  const sections = content?.sections || []

  const handleSectionChange = (sIdx, field, val) => {
    const updated = [...sections]
    updated[sIdx] = { ...updated[sIdx], [field]: val }
    onChange({ sections: updated })
  }

  const addSection = () => {
    const newId = `section-${Date.now()}`
    onChange({
      sections: [
        ...sections,
        { id: newId, title: 'New Policy Section', description: '', items: [] },
      ],
    })
  }

  const removeSection = (sIdx) => {
    onChange({ sections: sections.filter((_, i) => i !== sIdx) })
  }

  const handleItemChange = (sIdx, iIdx, val) => {
    const updated = [...sections]
    const items = [...(updated[sIdx].items || [])]
    items[iIdx] = val
    updated[sIdx] = { ...updated[sIdx], items }
    onChange({ sections: updated })
  }

  const addItem = (sIdx) => {
    const updated = [...sections]
    const items = [...(updated[sIdx].items || []), '']
    updated[sIdx] = { ...updated[sIdx], items }
    onChange({ sections: updated })
  }

  const removeItem = (sIdx, iIdx) => {
    const updated = [...sections]
    const items = (updated[sIdx].items || []).filter((_, i) => i !== iIdx)
    updated[sIdx] = { ...updated[sIdx], items }
    onChange({ sections: updated })
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-secondary uppercase mb-1">Page Title</label>
          <input
            type="text"
            value={content.title || ''}
            onChange={(e) => onChange({ title: e.target.value })}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
            placeholder="e.g. Terms & Conditions"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-secondary uppercase mb-1">Page Subtitle</label>
          <input
            type="text"
            value={content.subtitle || ''}
            onChange={(e) => onChange({ subtitle: e.target.value })}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
            placeholder="Brief disclaimer..."
          />
        </div>
      </div>

      <div className="space-y-4 pt-4 border-t border-border">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-dark">Policy Sections</h3>
            <p className="text-xs text-secondary">
              Each section renders in the side navigation and main content area
            </p>
          </div>
          <button
            type="button"
            onClick={addSection}
            className="btn-primary inline-flex items-center gap-1.5 text-xs py-2 px-3.5"
          >
            <FiPlus className="h-4 w-4" /> Add New Section
          </button>
        </div>

        <div className="space-y-6">
          {sections.map((sec, sIdx) => (
            <div key={sec.id || sIdx} className="rounded-2xl border border-border p-5 bg-cream-light/30 space-y-4">
              <div className="flex items-center justify-between border-b border-border/70 pb-3">
                <span className="text-sm font-bold text-primary">Section #{sIdx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeSection(sIdx)}
                  className="text-red-500 hover:text-red-700 inline-flex items-center gap-1 text-xs py-1 px-2.5 rounded-lg hover:bg-red-50"
                >
                  <FiTrash2 className="h-3.5 w-3.5" /> Remove Section
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-secondary uppercase mb-1">Section Title</label>
                  <input
                    type="text"
                    value={sec.title || ''}
                    onChange={(e) => handleSectionChange(sIdx, 'title', e.target.value)}
                    className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm font-semibold focus:outline-none"
                    placeholder="e.g. Shipping & Delivery Policy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-secondary uppercase mb-1">Section ID / Anchor</label>
                  <input
                    type="text"
                    value={sec.id || ''}
                    onChange={(e) => handleSectionChange(sIdx, 'id', e.target.value)}
                    className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm focus:outline-none"
                    placeholder="e.g. shipping"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-secondary uppercase mb-1">Section Description (Optional)</label>
                <textarea
                  rows="2"
                  value={sec.description || ''}
                  onChange={(e) => handleSectionChange(sIdx, 'description', e.target.value)}
                  className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm focus:outline-none"
                  placeholder="Introductory text for this section..."
                />
              </div>

              {/* Items / Clauses */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-secondary uppercase">
                    Bullet Points / Clauses ({sec.items?.length || 0})
                  </label>
                  <button
                    type="button"
                    onClick={() => addItem(sIdx)}
                    className="text-primary hover:text-primary-dark inline-flex items-center gap-1 text-xs font-bold"
                  >
                    <FiPlus className="h-3.5 w-3.5" /> Add Clause
                  </button>
                </div>

                <div className="space-y-2">
                  {(sec.items || []).map((item, iIdx) => (
                    <div key={iIdx} className="flex items-start gap-2">
                      <span className="mt-2 text-xs font-bold text-secondary">•</span>
                      <textarea
                        rows="2"
                        value={item}
                        onChange={(e) => handleItemChange(sIdx, iIdx, e.target.value)}
                        placeholder={`Clause ${iIdx + 1}...`}
                        className="flex-1 rounded-xl border border-border bg-white px-3 py-1.5 text-xs text-dark focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeItem(sIdx, iIdx)}
                        className="text-red-500 hover:text-red-700 p-1.5 rounded-lg hover:bg-red-50 mt-1"
                      >
                        <FiTrash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* =========================================================================
   5. PRIVACY POLICY TAB FORM
   ========================================================================= */
const PrivacyTabForm = ({ content, onChange }) => {
  const sections = content?.sections || []

  const handleSectionChange = (sIdx, field, val) => {
    const updated = [...sections]
    updated[sIdx] = { ...updated[sIdx], [field]: val }
    onChange({ sections: updated })
  }

  const addSection = () => {
    const newId = `privacy-${Date.now()}`
    onChange({
      sections: [
        ...sections,
        { id: newId, title: 'New Privacy Clause', description: '', items: [] },
      ],
    })
  }

  const removeSection = (sIdx) => {
    onChange({ sections: sections.filter((_, i) => i !== sIdx) })
  }

  const handleItemChange = (sIdx, iIdx, val) => {
    const updated = [...sections]
    const items = [...(updated[sIdx].items || [])]
    items[iIdx] = val
    updated[sIdx] = { ...updated[sIdx], items }
    onChange({ sections: updated })
  }

  const addItem = (sIdx) => {
    const updated = [...sections]
    const items = [...(updated[sIdx].items || []), '']
    updated[sIdx] = { ...updated[sIdx], items }
    onChange({ sections: updated })
  }

  const removeItem = (sIdx, iIdx) => {
    const updated = [...sections]
    const items = (updated[sIdx].items || []).filter((_, i) => i !== iIdx)
    updated[sIdx] = { ...updated[sIdx], items }
    onChange({ sections: updated })
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-secondary uppercase mb-1">Page Title</label>
          <input
            type="text"
            value={content.title || ''}
            onChange={(e) => onChange({ title: e.target.value })}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
            placeholder="e.g. Privacy Policy"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-secondary uppercase mb-1">Page Subtitle</label>
          <input
            type="text"
            value={content.subtitle || ''}
            onChange={(e) => onChange({ subtitle: e.target.value })}
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
            placeholder="Brief privacy statement..."
          />
        </div>
      </div>

      <div className="space-y-4 pt-4 border-t border-border">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-dark">Privacy Policy Sections</h3>
            <p className="text-xs text-secondary">
              Sections explaining data handling, user rights, and contact details
            </p>
          </div>
          <button
            type="button"
            onClick={addSection}
            className="btn-primary inline-flex items-center gap-1.5 text-xs py-2 px-3.5"
          >
            <FiPlus className="h-4 w-4" /> Add New Section
          </button>
        </div>

        <div className="space-y-6">
          {sections.map((sec, sIdx) => (
            <div key={sec.id || sIdx} className="rounded-2xl border border-border p-5 bg-cream-light/30 space-y-4">
              <div className="flex items-center justify-between border-b border-border/70 pb-3">
                <span className="text-sm font-bold text-primary">Section #{sIdx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeSection(sIdx)}
                  className="text-red-500 hover:text-red-700 inline-flex items-center gap-1 text-xs py-1 px-2.5 rounded-lg hover:bg-red-50"
                >
                  <FiTrash2 className="h-3.5 w-3.5" /> Remove Section
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-secondary uppercase mb-1">Section Title</label>
                  <input
                    type="text"
                    value={sec.title || ''}
                    onChange={(e) => handleSectionChange(sIdx, 'title', e.target.value)}
                    className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm font-semibold focus:outline-none"
                    placeholder="e.g. Information We Collect"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-secondary uppercase mb-1">Section ID / Anchor</label>
                  <input
                    type="text"
                    value={sec.id || ''}
                    onChange={(e) => handleSectionChange(sIdx, 'id', e.target.value)}
                    className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm focus:outline-none"
                    placeholder="e.g. information-collect"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-secondary uppercase mb-1">Description / Summary</label>
                <textarea
                  rows="2"
                  value={sec.description || ''}
                  onChange={(e) => handleSectionChange(sIdx, 'description', e.target.value)}
                  className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm focus:outline-none"
                  placeholder="Details for this privacy clause..."
                />
              </div>

              {/* Items */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-secondary uppercase">
                    Bullet Points ({sec.items?.length || 0})
                  </label>
                  <button
                    type="button"
                    onClick={() => addItem(sIdx)}
                    className="text-primary hover:text-primary-dark inline-flex items-center gap-1 text-xs font-bold"
                  >
                    <FiPlus className="h-3.5 w-3.5" /> Add Point
                  </button>
                </div>

                <div className="space-y-2">
                  {(sec.items || []).map((item, iIdx) => (
                    <div key={iIdx} className="flex items-start gap-2">
                      <span className="mt-2 text-xs font-bold text-secondary">•</span>
                      <textarea
                        rows="2"
                        value={item}
                        onChange={(e) => handleItemChange(sIdx, iIdx, e.target.value)}
                        placeholder={`Point ${iIdx + 1}...`}
                        className="flex-1 rounded-xl border border-border bg-white px-3 py-1.5 text-xs text-dark focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeItem(sIdx, iIdx)}
                        className="text-red-500 hover:text-red-700 p-1.5 rounded-lg hover:bg-red-50 mt-1"
                      >
                        <FiTrash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default PageContentManager