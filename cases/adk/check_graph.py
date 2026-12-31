"""Record real ADK events from two fixed, local MCP fixtures. No model service."""
import asyncio
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

from google.adk.agents.llm_agent import LlmAgent
from google.adk.cli.utils.graph_serialization import resolve_toolsets, serialize_agent
from google.adk.cli.utils.graph_visualization import plot_workflow_graph
from google.adk.models.base_llm import BaseLlm
from google.adk.models.llm_response import LlmResponse
from google.adk.runners import InMemoryRunner
from google.adk.tools.mcp_tool.mcp_session_manager import StdioConnectionParams
from google.adk.tools.mcp_tool.mcp_toolset import McpToolset
from google.genai import types
from mcp import StdioServerParameters
from pydantic import PrivateAttr

ORDER = [('inventory', 'box'), ('archive', 'retry'), ('archive', 'box')]


class ScriptedModel(BaseLlm):
    """Keep the experiment deterministic while exercising real tool dispatch."""

    _step: int = PrivateAttr(0)

    async def generate_content_async(self, llm_request, stream=False):
        index = self._step
        self._step += 1
        if index < len(ORDER):
            alias, word = ORDER[index]
            call = types.FunctionCall(
                name=f'{alias}_search', args={'word': word}, id=f'call{index + 1}'
            )
            part = types.Part(function_call=call)
        else:
            assert index == len(ORDER)
            part = types.Part(text='Done')
        yield LlmResponse(
            content=types.Content(role='model', parts=[part]), turn_complete=True
        )


def sort(word: str) -> str:
    """Unused function. Its declaration must never turn into a call."""
    raise AssertionError('Unexpected sort call')


async def capture(script):
    toolsets = []
    tools = [dict(name='sort', server='local', set='functions')]
    aliases = {}
    for alias in ('inventory', 'archive'):
        params = StdioConnectionParams(
            server_params=StdioServerParameters(
                command=sys.executable, args=[str(script), alias]
            ),
            timeout=30,
        )
        group = McpToolset(connection_params=params, tool_name_prefix=alias)
        toolsets.append(group)
        aliases[f'{alias}_search'] = alias
        tools.append(dict(server=alias, set='supply', name='search'))
    agent = LlmAgent(
        name='buyer', model=ScriptedModel(model='offline'),
        instruction='Test stock', tools=[*toolsets, sort],
    )
    runner = InMemoryRunner(agent=agent, app_name='stock')
    pending, calls = {}, []
    try:
        # Let the graph request be the first request to discover each server.
        for _ in range(2):
            tree = serialize_agent(agent, await resolve_toolsets(agent))
            dot = plot_workflow_graph({"root_agent": tree}, format="dot")
            leaves = {}
            for i, name in enumerate(aliases):
                parent = f"buyer/toolset_{i}"
                group = tree['tools'][i]
                assert group['id'] == parent
                assert group['children'] == [{'name': name, 'type': 'tool'}]
                edge = f'"{parent}" -> {name} '
                assert dot.count(edge) == 1
                leaves[name] = parent
                print(edge)
        session = await runner.session_service.create_session(app_name='stock', user_id='local')
        message = types.Content(role='user', parts=[types.Part(text='Go')])
        async for event in runner.run_async(
            user_id='local', session_id=session.id, new_message=message
        ):
            for call in event.get_function_calls():
                assert call.id and call.id not in pending
                print(call.id, call.name, leaves[call.name])
                assert call.name in leaves
                pending[call.id] = dict(
                    id=call.id, invocation=event.invocation_id,
                    server=aliases[call.name], set='supply', name='search',
                    agent=event.author,
                    at=datetime.fromtimestamp(event.timestamp, timezone.utc).isoformat(),
                )
            for response in event.get_function_responses():
                row = pending.pop(response.id)
                assert aliases[response.name] == row['server']
                assert event.invocation_id == row['invocation']
                # Drop arguments, return values and model messages.
                status = 'failed' if response.response['isError'] else 'ok'
                calls.append(dict(**row, status=status))
        assert not pending
        assert [(x['server'], x['status']) for x in calls] == [
            ('inventory', 'ok'), ('archive', 'failed'), ('archive', 'ok')
        ]
        return dict(tools=tools, calls=calls)
    finally:
        await runner.close()


if __name__ == '__main__':
    # verify.sh copies this script next to the checksum-verified fixture.
    fixture = Path(__file__).resolve().with_name('capture_tools.py')
    if not fixture.is_file():
        sys.exit('Place capture_tools.py beside this script.')
    data = asyncio.run(capture(fixture))
    with Path('adk.json').open('x') as stream:
        json.dump(data, stream, indent=2)
