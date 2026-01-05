# LangGraph Agent Guide

**Natural Language → QuerySpec with ReAct Pattern**

---

## Overview

The agent converts natural language queries into structured `QuerySpec` objects using the ReAct (Reasoning + Acting) pattern via LangGraph.

**Flow:**
```
User Query → Agent → execute_query() → Evaluate → Refine → AgentResponse
```

---

## Files

| File | Purpose |
|------|---------|
| `graph.py` | Agent creation and execution |
| `prompts/system.md` | Full system prompt with schema |
| `prompts/__init__.py` | Prompt loader |
| `tools/query_tool.py` | `execute_query()` tool |
| `tools/__init__.py` | Tool exports |

---

## Agent Architecture

### AgentResponse (Structured Output)

```python
class AgentResponse(BaseModel):
    query_spec: QuerySpec   # The generated query
    ai_message: str         # Explanation for user (Spanish)
    follow_ups: list[str]   # 2-3 refinement suggestions
```

### create_search_agent()

```python
def create_search_agent(db: AsyncSession):
    """Create ReAct agent with structured output."""

    # 1. Create LLM (OpenAI or Anthropic)
    model = create_chat_model()

    # 2. Create tool with DB access
    execute_query = create_execute_query_tool(db)

    # 3. Load system prompt
    system_prompt = load_system_prompt()

    # 4. Build agent with structured output
    return create_react_agent(
        model=model,
        tools=[execute_query],
        prompt=system_prompt,
        response_format=AgentResponse,
    )
```

### run_search_agent()

```python
async def run_search_agent(query: str, db: AsyncSession) -> AgentResponse:
    """Execute agent and extract structured response."""

    agent = create_search_agent(db)

    result = await agent.ainvoke(
        {"messages": [{"role": "user", "content": query}]},
        config={"recursion_limit": settings.agent_max_iterations},
    )

    # Extract structured response
    if "structured_response" in result:
        return result["structured_response"]

    # Fallback extraction
    # ...
```

---

## Tool: execute_query()

The agent's only tool for testing queries against the database.

```python
@tool
async def execute_query(query_spec_json: str) -> str:
    """
    Execute a QuerySpec against the database.

    Args:
        query_spec_json: JSON string of QuerySpec

    Returns:
        JSON with:
        - total_count: Number of matching funds
        - results: First 20 rows
        - error: Error message if failed
    """
```

### Tool Usage Example

Agent input:
```json
{
  "base": "instruments",
  "filters": {
    "id": "root",
    "logicalOperator": "AND",
    "children": [
      {
        "id": "f1",
        "type": "exposure",
        "exposureType": "top10positions",
        "operator": "fuzzy",
        "value": "Nvidia"
      }
    ]
  },
  "columns": ["name", "isin", "ytd_rate_of_return"],
  "sort": [{"column": "ytd_rate_of_return", "direction": "DESC"}],
  "page": 1,
  "pageSize": 25
}
```

Tool output:
```json
{
  "total_count": 127,
  "results": [
    {"id": 12345, "name": "Technology Growth Fund", "isin": "LU0123456789", "ytd_rate_of_return": 0.32},
    ...
  ],
  "error": null
}
```

---

## System Prompt Structure

Located at `prompts/system.md`:

### 1. Workflow Instructions
```markdown
1. Analyze the user query
2. Decide filter types (decision tree)
3. Build valid QuerySpec
4. Execute with execute_query()
5. Evaluate results
6. Iterate if needed (max 2 times)
```

### 2. Filter Decision Tree
```markdown
User mentions...
├─► Company name → top10positions (fuzzy)
├─► Sector → equitysector (exists)
├─► Country → countries (exists)
├─► Currency → currencies (exists)
├─► Fund/Manager name → column filter (fuzzy)
├─► Numeric metric → column filter (gt/lt/etc)
└─► Other → Check schema
```

### 3. Filter Structure Guide
- Leaf nodes: `type` + condition properties
- Group nodes: `logicalOperator` + `children`
- Invalid structures to avoid

### 4. Complete Database Schema
- All 97 columns with types
- Exposure types and subtypes
- Valid values for categories

### 5. Operators Reference
- Column operators
- Exposure operators
- Value formats

### 6. Examples
- Company search (top10positions fuzzy)
- Sector search (equitysector exists)
- Multiple conditions (AND)
- Fund name search (column fuzzy)
- OR conditions
- Numeric filters

### 7. AI Message Guidelines
```markdown
DO:
- Explain what you understood
- List criteria applied
- Mention result count
- Use Spanish

DON'T:
- Mention "QuerySpec"
- Use technical jargon
- Explain implementation details
```

---

## LLM Configuration

Supports multiple providers:

```python
def create_chat_model():
    if settings.llm_provider == "anthropic":
        return ChatAnthropic(
            model=settings.anthropic_model,  # claude-3-5-haiku-latest
            api_key=settings.anthropic_api_key,
            temperature=0,
        )

    # Default: OpenAI
    return ChatOpenAI(
        model=settings.openai_model,  # gpt-4o
        api_key=settings.openai_api_key,
        temperature=0,
    )
```

Environment variables:
```env
LLM_PROVIDER=anthropic  # or "openai"
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-3-5-haiku-latest
```

---

## ReAct Loop

The agent follows ReAct pattern:

1. **Reason**: Analyze query, plan filters
2. **Act**: Call `execute_query()`
3. **Observe**: Check results
4. **Repeat**: Refine if needed (max 2 iterations)
5. **Output**: Return AgentResponse

### Iteration Control

```python
result = await agent.ainvoke(
    {"messages": [{"role": "user", "content": query}]},
    config={"recursion_limit": settings.agent_max_iterations},  # Default: 10
)
```

---

## Error Handling

### Invalid JSON

```python
except json.JSONDecodeError as e:
    return json.dumps({
        "total_count": 0,
        "results": [],
        "error": f"Invalid JSON: {str(e)}"
    })
```

### Query Execution Error

```python
except Exception as e:
    return json.dumps({
        "total_count": 0,
        "results": [],
        "error": f"Query error: {str(e)}"
    })
```

### Agent-Level Errors

```python
# In search_service.py
try:
    agent_response = await run_search_agent(query, db)
except Exception as e:
    raise AgentError(
        message="Error processing natural language query",
        details={"error": str(e), "query": query},
    )
```

---

## Example Interaction

**User Query**: "fondos que inviertan en Nvidia con bajo TER"

**Agent Reasoning**:
1. "Nvidia" → Company name → top10positions fuzzy
2. "bajo TER" → total_expense_ratio < 0.01

**Agent Action**: execute_query() with:
```json
{
  "filters": {
    "logicalOperator": "AND",
    "children": [
      {"type": "exposure", "exposureType": "top10positions", "operator": "fuzzy", "value": "Nvidia"},
      {"type": "column", "column": "total_expense_ratio", "operator": "lt", "value": 0.01}
    ]
  }
}
```

**Tool Response**: 45 results found

**Agent Output**:
```json
{
  "query_spec": { ... },
  "ai_message": "Entiendo que buscas fondos que inviertan en Nvidia con costes bajos. He aplicado los siguientes criterios: posiciones en Nvidia y TER inferior al 1%. Se han encontrado 45 fondos.",
  "follow_ups": [
    "¿Quieres ver solo fondos de renta variable?",
    "¿Te interesa filtrar por rentabilidad positiva?"
  ]
}
```

---

## Debugging

Enable debug logging:

```python
import logging
logging.getLogger("app.agent").setLevel(logging.DEBUG)
```

Logs include:
- LLM provider/model used
- QuerySpec being executed
- SQL generated
- Result counts
- Agent messages

---

*See also: [Backend Architecture](./architecture.md) | [Query Builder](./query-builder.md)*
