import { motion } from 'framer-motion';

export default function FadeUp({ children, delay = 0, className = '' }) {
  return (
    <motion.div
      initial={{ opacity: 1, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.25, ease: 'easeOut', delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
