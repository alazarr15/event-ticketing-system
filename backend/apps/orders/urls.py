from django.urls import path
from apps.orders.views import MyTicketsListView, PurchaseTicketsView

urlpatterns = [
    path("orders/purchase/", PurchaseTicketsView.as_view(), name="orders-purchase"),
    path("tickets/mine/", MyTicketsListView.as_view(), name="tickets-mine"),
]
