import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FiFacebook, FiTwitter, FiInstagram, FiYoutube } from 'react-icons/fi'
import logo from '../../assets/icons/logo.png'

const Footer = () => {
  const { t } = useTranslation()

  return (
    <footer className="mt-8 bg-dark text-white sm:mt-12">
      <div className="container-custom py-8 sm:py-10 lg:py-12">
        <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          <div className="sm:col-span-2 lg:col-span-1">
            <div className="flex w-full max-w-[260px] flex-col items-center sm:max-w-[300px]">
              <img
                src={logo}
                alt="OpenWholesale Logo"
                className="h-auto max-h-36 w-full object-contain sm:max-h-44"
              />
              <p className="max-w-md text-sm leading-relaxed text-gray-400">{t('footer.description')}</p>
            </div>
          </div>

          <div>
            <h3 className="mb-3 font-semibold sm:mb-4">{t('footer.quickLinks')}</h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:block sm:space-y-2">
              <li><Link to="/" className="text-gray-400 hover:text-white">{t('nav.home')}</Link></li>
              <li><Link to="/shop" className="text-gray-400 hover:text-white">{t('footer.shop')}</Link></li>
              <li><Link to="/categories" className="text-gray-400 hover:text-white">{t('nav.categories')}</Link></li>
              <li><Link to="/shop?sort=discount" className="text-gray-400 hover:text-white">{t('nav.deals')}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 font-semibold sm:mb-4">{t('footer.customerService')}</h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:block sm:space-y-2">
              <li><Link to="/about" className="text-gray-400 hover:text-white">About Us</Link></li>
              <li><Link to="/contact" className="text-gray-400 hover:text-white">Contact Us</Link></li>
              <li><Link to="/privacy-policy" className="text-gray-400 hover:text-white">Privacy Policy</Link></li>
              <li><Link to="/terms-conditions" className="text-gray-400 hover:text-white">Terms & Conditions</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 font-semibold sm:mb-4">{t('footer.followUs')}</h3>
            <div className="flex gap-3 sm:gap-4">
              <a href="#" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 text-gray-400 hover:text-white" aria-label="Facebook"><FiFacebook className="h-5 w-5" /></a>
              <a href="#" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 text-gray-400 hover:text-white" aria-label="Twitter"><FiTwitter className="h-5 w-5" /></a>
              <a href="#" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 text-gray-400 hover:text-white" aria-label="Instagram"><FiInstagram className="h-5 w-5" /></a>
              <a href="#" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 text-gray-400 hover:text-white" aria-label="YouTube"><FiYoutube className="h-5 w-5" /></a>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-gray-800 pt-6 text-center sm:pt-8">
          <p className="text-xs text-gray-400 sm:text-sm">
            © {new Date().getFullYear()} OpenWholesale. {t('footer.rights')}
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer