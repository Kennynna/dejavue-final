/// Outcome of a recoverable operation: either a value or a typed failure.
sealed class Result<T> {
  const Result();
}

final class Ok<T> extends Result<T> {
  const Ok(this.value);
  final T value;
}

final class Err<T> extends Result<T> {
  const Err(this.failure);
  final ApiFailure failure;
}

/// Why an API call failed. [message] is safe to show to the user.
sealed class ApiFailure implements Exception {
  const ApiFailure(this.message);
  final String message;

  @override
  String toString() => message;
}

/// No connection, timeout or DNS failure.
final class NetworkFailure extends ApiFailure {
  const NetworkFailure() : super('Нет связи с сервером. Проверьте подключение.');
}

/// The server answered with a non-2xx status.
final class HttpFailure extends ApiFailure {
  const HttpFailure(this.statusCode, String message) : super(message);
  final int statusCode;
}

/// The response body was not what the app expects.
final class ParseFailure extends ApiFailure {
  const ParseFailure() : super('Не удалось загрузить данные');
}

extension ResultValue<T> on Result<T> {
  /// Returns the value or throws the failure (for `AsyncValue` providers).
  T unwrap() => switch (this) {
    Ok(:final value) => value,
    Err(:final failure) => throw failure,
  };
}
