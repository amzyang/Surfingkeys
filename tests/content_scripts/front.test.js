it('delivers the first omnibar request once the frontend acknowledges initialization', async () => {
    const origin = 'chrome-extension://surfingkeys';
    global.chrome = {
        runtime: {
            getURL: (path) => `${origin}/${path.replace(/^\//, '')}`,
            onMessage: {addListener: jest.fn()},
        },
    };
    const createFront = require('../../src/content_scripts/front.js').default;
    const front = createFront({}, {}, {}, {}, {});
    front.openOmnibar({type: 'URLs'});

    // jsdom only creates a contentWindow for iframes outside a shadow root.
    const iframe = document.documentElement.lastElementChild.shadowRoot.querySelector('iframe');
    const donor = document.body.appendChild(document.createElement('iframe'));
    Object.defineProperty(iframe, 'contentWindow', {value: donor.contentWindow});
    const send = jest.spyOn(iframe.contentWindow, 'postMessage').mockImplementation(() => {});
    iframe.dispatchEvent(new Event('load'));
    const actions = () => send.mock.calls.map(([data]) => data.surfingkeys_frontend_data.action);
    expect(actions()).toEqual(['initFrontend']);

    window.dispatchEvent(new MessageEvent('message', {
        origin, source: iframe.contentWindow,
        data: {surfingkeys_uihost_data: {action: 'initFrontendAck'}},
    }));
    await Promise.resolve();
    expect(actions()).toEqual(['initFrontend', 'openOmnibar']);
});
