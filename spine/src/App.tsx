import { TripProvider, useTrip } from './context/TripContext';
import { useHashRoute } from './lib/useHashRoute';
import { TabBar } from './components/TabBar';
import { generateSampleTrip } from './lib/sampleTrip';
import { NowView } from './views/NowView';
import { TimelineView } from './views/TimelineView';
import { ChainsView } from './views/ChainsView';
import { WalletView } from './views/WalletView';
import { ReadyView } from './views/ReadyView';
import { SetupHome } from './entry/SetupHome';
import { CreateTripForm } from './entry/CreateTripForm';
import { PlaceForm } from './entry/PlaceForm';
import { BookingForm } from './entry/BookingForm';
import { ChainForm } from './entry/ChainForm';
import { MustForm } from './entry/MustForm';

function Onboarding() {
  const { setTrip } = useTrip();
  return (
    <div className="app-view">
      <h1>Spine</h1>
      <p>A trip companion that works with no signal. Start empty, or load the sample trip to see it populated.</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 20 }}>
        <button type="button" onClick={() => setTrip(generateSampleTrip())}>
          Load sample trip
        </button>
        <button type="button" onClick={() => (window.location.hash = '/setup/new-trip')}>
          Create a new trip
        </button>
      </div>
    </div>
  );
}

function RoutedView({ route }: { route: string }) {
  const segments = route.split('/').filter(Boolean);
  const [top, ...rest] = segments;

  switch (top) {
    case 'timeline':
      return <TimelineView />;
    case 'chains':
      return <ChainsView />;
    case 'wallet':
      return <WalletView />;
    case 'ready':
      return <ReadyView />;
    case 'setup':
      return <SetupRouter parts={rest} />;
    case 'now':
    default:
      return <NowView />;
  }
}

function SetupRouter({ parts }: { parts: string[] }) {
  const [section, id] = parts;
  switch (section) {
    case 'new-trip':
      return <CreateTripForm />;
    case 'place':
      return <PlaceForm placeId={id} />;
    case 'booking':
      return <BookingForm bookingId={id} />;
    case 'chain':
      return <ChainForm chainId={id} />;
    case 'must':
      return <MustForm mustId={id} />;
    default:
      return <SetupHome />;
  }
}

function Shell() {
  const { trip } = useTrip();
  const [route, navigate] = useHashRoute();
  const isSetup = route.startsWith('/setup');

  if (!trip && !isSetup) {
    return (
      <div className="app-shell">
        <Onboarding />
      </div>
    );
  }

  return (
    <div className="app-shell">
      <RoutedView route={route} />
      {!isSetup && trip && <TabBar route={route} navigate={navigate} />}
    </div>
  );
}

function App() {
  return (
    <TripProvider>
      <Shell />
    </TripProvider>
  );
}

export default App;
