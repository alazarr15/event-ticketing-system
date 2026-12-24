from rest_framework import serializers


class CheckInScanSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=64, trim_whitespace=True)
