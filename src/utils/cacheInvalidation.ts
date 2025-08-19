import { CacheService, CACHE_KEYS } from '../services/cache/cacheService';

/**
 * Utilitaires pour invalider le cache de manière intelligente
 * après des modifications de données
 */

export class CacheInvalidation {
  
  // Invalider le cache après création/modification d'utilisateur
  static afterUserChange() {
    CacheService.invalidateQueries([
      CACHE_KEYS.USERS,
      CACHE_KEYS.USER_STATS,
      CACHE_KEYS.AGENTS,
      CACHE_KEYS.STAFF,
      CACHE_KEYS.MANAGERS,
      CACHE_KEYS.DASHBOARD_STATS
    ]);
  }
  
  // Invalider le cache après création/modification de lotto
  static afterLottoChange() {
    CacheService.invalidateQueries([
      CACHE_KEYS.LOTTOS,
      CACHE_KEYS.LOTTO_TEMPLATES,
      CACHE_KEYS.LOTTO_STATS,
      CACHE_KEYS.DASHBOARD_STATS
    ]);
  }
  
  // Invalider le cache après participation lotto
  static afterLottoParticipation() {
    CacheService.invalidateQueries([
      CACHE_KEYS.LOTTO_PARTICIPATIONS,
      CACHE_KEYS.TICKET_ANALYSIS,
      CACHE_KEYS.DASHBOARD_STATS
    ]);
  }
  
  // Invalider le cache après paiement
  static afterPayment() {
    CacheService.invalidateQueries([
      CACHE_KEYS.PAID_TICKETS,
      CACHE_KEYS.LOTTO_PARTICIPATIONS,
      CACHE_KEYS.TICKET_ANALYSIS,
      CACHE_KEYS.DASHBOARD_STATS
    ]);
  }
  
  // Invalider le cache après crédit de portefeuille
  static afterWalletCredit() {
    CacheService.invalidateQueries([
      CACHE_KEYS.AGENT_WALLETS,
      CACHE_KEYS.STAFF_WALLETS,
      CACHE_KEYS.WALLET_STATS,
      CACHE_KEYS.CREDIT_HISTORY,
      CACHE_KEYS.DASHBOARD_STATS
    ]);
  }
  
  // Invalider le cache après transfert
  static afterTransfer() {
    CacheService.invalidateQueries([
      CACHE_KEYS.AGENT_WALLETS,
      CACHE_KEYS.STAFF_WALLETS,
      CACHE_KEYS.TRANSFER_TRACKING,
      CACHE_KEYS.TRANSACTIONS,
      CACHE_KEYS.DASHBOARD_STATS
    ]);
  }
  
  // Invalider le cache après approbation
  static afterApproval() {
    CacheService.invalidateQueries([
      CACHE_KEYS.APPROVAL_HISTORY,
      CACHE_KEYS.LOTTOS,
      CACHE_KEYS.LOTTO_PARTICIPATIONS,
      CACHE_KEYS.DASHBOARD_STATS
    ]);
  }
  
  // Invalider le cache après modification de configuration
  static afterConfigChange() {
    CacheService.invalidateQueries([
      CACHE_KEYS.COMMISSION_CONFIG,
      CACHE_KEYS.PAYMENT_LIMITS,
      CACHE_KEYS.PRINTER_CONFIG
    ]);
  }
  
  // Invalider le cache pour un utilisateur spécifique
  static afterUserSpecificChange(userId: string) {
    CacheService.invalidateQueries([
      `${CACHE_KEYS.TRANSACTIONS}_${userId}`,
      `${CACHE_KEYS.LOTTO_PARTICIPATIONS}_${userId}`,
      `${CACHE_KEYS.DASHBOARD_STATS}_agent_${userId}`,
      `${CACHE_KEYS.DASHBOARD_STATS}_staff_${userId}`
    ]);
  }
  
  // Invalider le cache de manière sélective selon l'action
  static afterAction(action: string, context?: any) {
    switch (action) {
      case 'user_created':
      case 'user_updated':
      case 'user_status_changed':
        this.afterUserChange();
        break;
        
      case 'lotto_created':
      case 'lotto_updated':
      case 'lotto_deleted':
      case 'lotto_status_changed':
        this.afterLottoChange();
        break;
        
      case 'lotto_participation':
        this.afterLottoParticipation();
        break;
        
      case 'payment_processed':
        this.afterPayment();
        break;
        
      case 'wallet_credited':
        this.afterWalletCredit();
        break;
        
      case 'transfer_completed':
        this.afterTransfer();
        break;
        
      case 'approval_voted':
      case 'approval_processed':
        this.afterApproval();
        break;
        
      case 'config_updated':
        this.afterConfigChange();
        break;
        
      default:
        console.warn(`Unknown cache invalidation action: ${action}`);
    }
  }
}