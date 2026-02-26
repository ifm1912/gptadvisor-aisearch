"""GPTAdvisor Data API service - HTTP client for external data API."""

import logging
from datetime import datetime, timedelta
from typing import Any

import httpx

from app.core.config import settings
from app.core.exceptions import ExternalAPIError

logger = logging.getLogger(__name__)


class GPTAdvisorAPIService:
    """
    HTTP client for GPTAdvisor Data API.

    Provides methods to fetch:
    - Instrument details
    - Performance data
    - Risk metrics
    - Exposure/holdings data
    - Documents
    """

    def __init__(self):
        self.base_url = settings.gptadvisor_base_url.rstrip("/")
        self.entity = settings.gptadvisor_entity
        self.token = settings.gptadvisor_token
        self.timeout = settings.gptadvisor_timeout
        self.client: httpx.AsyncClient | None = None

    async def start(self):
        """Initialize the shared HTTP client."""
        if self.client is None:
            self.client = httpx.AsyncClient(
                timeout=self.timeout,
                verify=settings.gptadvisor_verify_ssl,
                limits=httpx.Limits(max_keepalive_connections=20, max_connections=100),
            )
            logger.info("GPTAdvisor API service started")

    async def close(self):
        """Close the shared HTTP client."""
        if self.client:
            await self.client.aclose()
            self.client = None
            logger.info("GPTAdvisor API service stopped")

    def _get_headers(self) -> dict[str, str]:
        """Get common headers for API requests."""
        return {
            "Content-Type": "application/json",
            "Accept": "application/json",
        }

    def _get_auth_params(self) -> dict[str, str]:
        """Get authentication query parameters."""
        return {
            "token": self.token,
            "entity": self.entity,
        }

    async def _make_request(
        self,
        method: str,
        endpoint: str,
        params: dict[str, Any] | list[tuple[str, str]] | None = None,
        json_data: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """
        Make an HTTP request to the GPTAdvisor API.

        Args:
            method: HTTP method (GET, POST, etc.)
            endpoint: API endpoint path
            params: Query parameters (auth params are added automatically).
                Can be a dict or list of tuples (for repeated keys like documentType[]).
            json_data: JSON body for POST requests

        Returns:
            Response JSON as dict

        Raises:
            ExternalAPIError: On API errors
        """
        url = f"{self.base_url}{endpoint}"

        # Merge auth params with any additional params
        auth_params = self._get_auth_params()
        if isinstance(params, list):
            all_params = list(auth_params.items()) + params
        else:
            all_params = {**auth_params, **(params or {})}

        try:
            # Use shared client if available, otherwise create one (fallback)
            if self.client:
                response = await self.client.request(
                    method=method,
                    url=url,
                    headers=self._get_headers(),
                    params=all_params,
                    json=json_data,
                )
            else:
                async with httpx.AsyncClient(timeout=self.timeout) as client:
                    response = await client.request(
                        method=method,
                        url=url,
                        headers=self._get_headers(),
                        params=all_params,
                        json=json_data,
                    )

            if response.status_code == 404:
                logger.warning(f"Resource not found: {endpoint}")
                return {}

            response.raise_for_status()
            return response.json()

        except httpx.TimeoutException as e:
            logger.error(f"Timeout calling GPTAdvisor API: {endpoint}")
            raise ExternalAPIError(
                message="GPTAdvisor API timeout",
                details={"endpoint": endpoint, "error": str(e)},
            )
        except httpx.HTTPStatusError as e:
            logger.error(f"HTTP error from GPTAdvisor API: {e.response.status_code}")
            raise ExternalAPIError(
                message=f"GPTAdvisor API error: {e.response.status_code}",
                details={
                    "endpoint": endpoint,
                    "status_code": e.response.status_code,
                    "error": str(e),
                },
            )
        except Exception as e:
            logger.error(f"Error calling GPTAdvisor API: {e}")
            raise ExternalAPIError(
                message="GPTAdvisor API error",
                details={"endpoint": endpoint, "error": str(e)},
            )

    async def get_instrument(self, instrument_id: str) -> dict[str, Any]:
        """
        Get basic instrument details.

        Args:
            instrument_id: UUID of the instrument

        Returns:
            Instrument data dict
        """
        endpoint = f"/instrument/{instrument_id}"

        logger.debug(f"Fetching instrument: {instrument_id}")
        return await self._make_request("GET", endpoint)

    async def get_risks(self, instrument_id: str) -> dict[str, Any]:
        """
        Get risk metrics for an instrument.

        Args:
            instrument_id: UUID of the instrument

        Returns:
            Risk metrics dict with periods (Y1, Y3, Y5)
        """
        endpoint = f"/stats/{instrument_id}/risks"

        logger.debug(f"Fetching risks: {instrument_id}")
        return await self._make_request("GET", endpoint)

    async def get_exposure(self, instrument_id: str) -> dict[str, Any]:
        """
        Get exposure/holdings data for an instrument.

        Args:
            instrument_id: UUID of the instrument

        Returns:
            Exposure data dict with multiple exposure types
        """
        endpoint = f"/exposure/{instrument_id}"

        logger.debug(f"Fetching exposure: {instrument_id}")
        return await self._make_request("GET", endpoint)

    async def get_documents(
        self,
        instrument_id: str,
        document_types: list[str] | None = None,
        language: str = "ES",
    ) -> dict[str, Any]:
        """
        Get documents for an instrument.

        Args:
            instrument_id: UUID of the instrument
            document_types: Optional list of document types to filter
                (KID, MC, BRO, SP, MR)
            language: Language for document names (default: "ES")

        Returns:
            Documents response dict with 'data' array
        """
        endpoint = f"/documents/{instrument_id}/fund-info"

        if document_types is None:
            document_types = ["KID", "MC", "BRO", "SP", "MR"]

        # Use list of tuples for repeated documentType[] params (robust serialization)
        params: list[tuple[str, str]] = [("language", language)]
        for dt in document_types:
            params.append(("documentType[]", dt))

        logger.debug(f"Fetching documents: {instrument_id}")
        return await self._make_request("GET", endpoint, params=params)

    async def get_performance(
        self,
        instrument_ids: list[str],
        start_date: str | None = None,
        end_date: str | None = None,
    ) -> dict[str, Any]:
        """
        Get performance data for instruments.

        Args:
            instrument_ids: List of instrument UUIDs (max 2 for fund + benchmark)
            start_date: Start date (ISO format YYYY-MM-DD), defaults to 5 years ago
            end_date: End date (ISO format YYYY-MM-DD), defaults to today

        Returns:
            Performance data with series and accumulated metrics
        """
        endpoint = "/stats/performance"

        # Default date range: 5 years
        if not end_date:
            end_date = datetime.now().strftime("%Y-%m-%d")
        if not start_date:
            start_date = (datetime.now() - timedelta(days=5 * 365)).strftime("%Y-%m-%d")

        json_data = {
            "instruments": instrument_ids,
            "start": start_date,
            "end": end_date,
        }

        logger.debug(f"Fetching performance: {instrument_ids} from {start_date} to {end_date}")
        return await self._make_request("POST", endpoint, json_data=json_data)

    async def get_full_product_detail(self, instrument_id: str) -> dict[str, Any]:
        """
        Get all product data in parallel.

        Makes concurrent API calls to fetch:
        - Instrument details
        - Risk metrics
        - Exposure data
        - Documents
        
        Then fetches Performance data once Instrument is available (for benchmark ID).

        Args:
            instrument_id: UUID of the instrument

        Returns:
            Combined dict with all product data
        """
        import asyncio

        logger.info(f"Fetching full product detail: {instrument_id}")

        # Start independent tasks immediately
        # These don't depend on instrument data, so we can start them now
        instrument_task = asyncio.create_task(self.get_instrument(instrument_id))
        risks_task = asyncio.create_task(self.get_risks(instrument_id))
        exposure_task = asyncio.create_task(self.get_exposure(instrument_id))
        documents_task = asyncio.create_task(self.get_documents(instrument_id))

        # We need instrument data to proceed with performance (need benchmark ID)
        try:
            instrument_data = await instrument_task
        except Exception as e:
            # If instrument fails, we can't proceed. 
            # Let the error propagate. Other tasks will eventually complete or fail in background.
            raise e

        if not instrument_data:
            raise ExternalAPIError(
                message="Instrument not found",
                details={"instrument_id": instrument_id},
            )

        # Get benchmark ID if available - check benchmarks[] array first
        benchmarks = instrument_data.get("benchmarks", [])
        if benchmarks and isinstance(benchmarks, list) and len(benchmarks) > 0:
            benchmark_id = benchmarks[0].get("id")
        else:
            benchmark_id = instrument_data.get("benchmark_id") or instrument_data.get("benchmarkId")

        performance_ids = [instrument_id]
        if benchmark_id:
            performance_ids.append(benchmark_id)

        # Fetch performance now that we have IDs
        performance_task = asyncio.create_task(self.get_performance(performance_ids))

        # Wait for remaining tasks
        # Note: instrument_task is already done.
        risks_data, exposure_data, documents_data, performance_data = await asyncio.gather(
            risks_task,
            exposure_task,
            documents_task,
            performance_task,
            return_exceptions=True,
        )

        # Handle potential errors from gather
        def safe_result(result: Any) -> dict[str, Any]:
            if isinstance(result, Exception):
                logger.warning(f"API call failed: {result}")
                return {}
            return result

        return {
            "instrument": instrument_data,
            "risks": safe_result(risks_data),
            "exposure": safe_result(exposure_data),
            "documents": safe_result(documents_data),
            "performance": safe_result(performance_data),
        }


# Singleton instance
gptadvisor_api_service = GPTAdvisorAPIService()
