import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {TextProvider,TextScope,TextExplorer,TextCollectionView,TextConversation} from '../src/react';
import {articleScenario,chatScenario,eventsScenario} from '../example/fixtures/reader-scenarios';
test('reference renderer uses explicit anchors, not numeric text guessing',()=>{
 const data=articleScenario();data.items[0].content.blocks[1].parts[0].text+=' [999]';
 const html=renderToStaticMarkup(React.createElement(TextProvider,{data,children:React.createElement(TextScope,{level:'blocks',itemId:'article',children:React.createElement(TextExplorer,{edges:'citations',mode:'references'})})}));
 assert.ok(html.includes('[999]'));assert.ok(!html.includes('data-reference-target="999"'));
 assert.ok(html.includes('source-1'));assert.ok(html.includes('References:'));
});
test('collection and conversation originals render against unified provider',()=>{
 const collection=renderToStaticMarkup(React.createElement(TextProvider,{data:eventsScenario(),children:React.createElement(TextScope,{level:'items',children:React.createElement(TextCollectionView,{mode:'reader'})})}));
 assert.match(collection,/chat-thread/);assert.match(collection,/Items &amp; content/);
 const chat=renderToStaticMarkup(React.createElement(TextProvider,{data:chatScenario(),children:React.createElement(TextScope,{level:'blocks',itemId:'chat',children:React.createElement(TextConversation)})}));
 assert.match(chat,/Participants/);assert.match(chat,/Tool calls &amp; structured content/);
});
