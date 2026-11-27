// Module registry for client dashboard
// Add new modules here as you implement them
import ProductCatalogModule from './ProductCatalogModule';
import PortfolioModule from './PortfolioModule';
import { ManageClientsModule } from './ManageClientsModule';
import { ManageSellersModule } from './ManageSellersModule';
import NotesModule from './NotesModule';
import VehiclesModule from './VehiclesModule';

export const moduleRegistry: Record<string, React.ComponentType<any>> = {
  'productcatalog': ProductCatalogModule,
  'portfolio': PortfolioModule,
  'manageclients': ManageClientsModule,
  'managesellers': ManageSellersModule,
  'notes': NotesModule,
  'vehicles': VehiclesModule,
};

export { ManageClientsModule, ManageSellersModule }; 