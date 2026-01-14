import React from 'react'
import { motion } from 'framer-motion'
import { Mail, Phone, MapPin } from 'lucide-react'

const Footer = () => {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-content">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="footer-brand"
          >
            <img src="/ssv.jpg" alt="SSV Logo" className="footer-logo" />
            <h3 className="footer-brand-name">Shree Siddhivinayak Classes</h3>
            <p className="footer-tagline">
              Empowering students with AI-powered learning solutions
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="footer-links"
          >
            <h4 className="footer-heading">Quick Links</h4>
            <a href="#features">Features</a>
            <a href="#ai">AI Assistant</a>
            <a href="#courses">Courses</a>
            <a href="#reviews">Reviews</a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="footer-contact"
          >
            <h4 className="footer-heading">Contact</h4>
            <div className="contact-item">
              <Mail size={16} />
              <span>info@ssvclasses.com</span>
            </div>
            <div className="contact-item">
              <Phone size={16} />
              <span>+91 XXXXX XXXXX</span>
            </div>
            <div className="contact-item">
              <MapPin size={16} />
              <span>Gujarat, India</span>
            </div>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="footer-bottom"
        >
          <p>&copy; 2026 Shree Siddhivinayak Classes. All rights reserved.</p>
        </motion.div>
      </div>
    </footer>
  )
}

export default Footer
