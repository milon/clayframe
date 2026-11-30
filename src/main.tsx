import { render } from 'preact';
import { App } from './app';
import { startPwa } from './state/pwa';
import './state/theme';
import './styles.css';

/** Force the phone shell in wide browsers (IDE preview): /?mobile=1 */
if (new URLSearchParams(location.search).has('mobile')) {
  document.documentElement.dataset.layout = 'phone';
}

render(<App />, document.getElementById('app')!);
startPwa();
