import { render } from 'preact';
import { App } from './app';
import { startPwa } from './state/pwa';
import './styles.css';

render(<App />, document.getElementById('app')!);
startPwa();
