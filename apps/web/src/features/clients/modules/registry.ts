// Module registry for client dashboard
// Add new modules here as you implement them
import ProductCatalogModule from './ProductCatalogModule';
import PortfolioModule from './PortfolioModule';
import { ManageClientsModule } from './ManageClientsModule';
import { ManageSellersModule } from './ManageSellersModule';
import NotesModule from './NotesModule';

export const moduleRegistry: Record<string, React.ComponentType<any>> = {
  'productcatalog': ProductCatalogModule,
  'portfolio': PortfolioModule,
  'manageclients': ManageClientsModule,
  'managesellers': ManageSellersModule,
  'notes': NotesModule,
};

export { ManageClientsModule, ManageSellersModule }; 